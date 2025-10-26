import express from 'express'
import { meetingModel, userModel, recordingModel } from './mongooseModel.js'
import zod from 'zod'
import jwt from 'jsonwebtoken'
import { updatePeerId, removeParticipant, updateAudio, updateVideo, addAndFetchParticipant, incrementRecordingCount, saveRecordingUrl } from "./dbOperations.js"
import 'dotenv/config'
import path from 'path';
import fs from 'fs';
import { createClient } from "@supabase/supabase-js";
import mongoose from 'mongoose';
import { exec } from 'child_process'
const ObjectId = mongoose.Types.ObjectId;

export const publicRoutes = express.Router()
export const protectedRoutes = express.Router()
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
const BUCKET = process.env.SUPABASE_BUCKET;

publicRoutes.get('/test',async (req,res)=>{
  // user1
  const userId = '68c7f99def5bd0ef28ddcb81'
  const peerId = 'e2b7315e-34c0-4f76-9fd6-478f6dd07810'
  const meetingId = '68ca58c6fecf38cd467bb2b2'
  const data = await incrementRecordingCount(meetingId)
  res.send({msg:data})
})

const signin = zod.object({
  email: zod.email(),
  password: zod.string().min(5)
})

const signInDetailsCheck = (req, res, next) => {
  const result = signin.safeParse(req.body)
  if (result.success) {
      next()
  }
  else {
      res.status(401).send('invalid credentials')
  }
}

publicRoutes.post('/signin', signInDetailsCheck, async (req, res) => {
  try {
      let record = await userModel.findOne({ ...req.body }).select({ name: 1, _id: 1,role:1 })
      if (record == null) {
          res.status(401).send('no records found')
          return
      }
      else {
          record = record.toObject();
          record._id = record._id.toString()
          const token = jwt.sign(record, process.env.JWT_SECRET);
          res.cookie('token', token, { httpOnly: true, sameSite: 'none', secure: true, expires: new Date(Date.now() + 24 * 3600000) })
          res.send(record)
      }
  }
  catch (err) {
      console.log("sign in error", err)
      res.status(500).send('Internal Server Error')
  }
})


const signup = zod.object({
  name: zod.string(),
  email: zod.email(),
  password: zod.string().min(5)
})

const signUpDetailsCheck = (req, res, next) => {
  const result = signup.safeParse(req.body)
  if (result.success) {
      next()
  }
  else {
      res.status(401).send('invalid credentials')
  }
}


publicRoutes.post('/signup',signUpDetailsCheck, async (req, res) => {
  try {
      let record = await userModel.findOne({ email: req.body.email })
      if (record) {
          res.status(401).send({ message: 'email already exists' })
          return
      }
      else {
          let user = new userModel({ ...req.body })
          let t = await user.save()
          res.send('user created successfully!!')
      }
  }
  catch (err) {
      console.log('sign up error', err)
      res.status(500).send('Internal server error')
  }
})


publicRoutes.get('/health', (req, res) => {
  res.status(200).send('healthy');
})

protectedRoutes.post('/uploadChunk', express.raw({ type: "video/webm", limit: "100mb" }), async (req, res) => {
  const meetingId = req.query.meetingId
  const userId = req.query.userId
  const attempt = req.query.attempt
  const id = req.query.id

  try{


    if (!req.body || req.body.length === 0) {
      let startTime,tempTime;
      tempTime = startTime = Date.now()
      console.log(`⚡ Null chunk received — triggering merge for user :${userId}`);

      // Supabase paths
      const chunksFolderPath = `${meetingId}/${userId}/${attempt}/chunks/`;
      const mergedFolderPath = `${meetingId}/${userId}/${attempt}/merged/`;

      // ✅ Base local temp directories
      const baseDir = path.join("temp_merge", meetingId, userId, attempt);
      const chunksDir = path.join(baseDir, "chunks");
      const mergedDir = path.join(baseDir, "merged");
      const listFile = path.join(baseDir, "list.txt");

      // Create folders
      fs.mkdirSync(chunksDir, { recursive: true });
      fs.mkdirSync(mergedDir, { recursive: true });

      console.log(`file path created in server ${userId}`,(Date.now()-tempTime)/1000)
      tempTime = Date.now()

      // List all chunks from Supabase
      const { data: files, error: listError } = await supabase.storage
        .from(BUCKET)
        .list(chunksFolderPath);

      if (listError) throw listError;
      if (!files || files.length === 0)
        return res.status(400).json({ msg: "No chunks found for merging" });

      console.log(`Fetched the list of chunks available ${userId}`,(Date.now()-tempTime)/1000)
      tempTime = Date.now()

      /* ----------------------------------------------------------
         1️⃣ Download all chunks to local folder
      ---------------------------------------------------------- */
      const localFiles = [];
      for (const file of files) {
        // if (file.name.includes("final_merged.webm")) continue;

        const { data, error: downloadError } = await supabase.storage
          .from(BUCKET)
          .download(`${chunksFolderPath}${file.name}`);
        if (downloadError) throw downloadError;

        const localPath = path.join(chunksDir, file.name);
        const buffer = Buffer.from(await data.arrayBuffer());
        fs.writeFileSync(localPath, buffer);
        localFiles.push(localPath);
      }

      console.log(`Downloaded all the chunks ${userId}`,(Date.now()-tempTime)/1000)
      tempTime = Date.now()

      /* ----------------------------------------------------------
         2️⃣ Sort files by chunk index
      ---------------------------------------------------------- */
      localFiles.sort((a, b) => {
        const n1 = parseInt(a.match(/chunk_(\d+)/)?.[1] || 0);
        const n2 = parseInt(b.match(/chunk_(\d+)/)?.[1] || 0);
        return n1 - n2;
      });


      /* ----------------------------------------------------------
         4️⃣ merge chunks
      ---------------------------------------------------------- */
      const outputPath = path.join(mergedDir, "final_merged.webm");

       const writeStream = fs.createWriteStream(outputPath);
          
       localFiles.forEach((chunkFile) => {
            const chunkData = fs.readFileSync(chunkFile);
            writeStream.write(chunkData);
          });
          
      writeStream.end();

      // writeStream.on("finish", async () => {

      //   console.log('mergerd all the chunks',(Date.now()-tempTime)/1000)
      // tempTime = Date.now()




      // /* ----------------------------------------------------------
      //    5️⃣ Upload merged file to Supabase
      // ---------------------------------------------------------- */
      // const mergedBuffer = fs.readFileSync(outputPath);
      // const { error: uploadError } = await supabase.storage
      //   .from(BUCKET)
      //   .upload(`${mergedFolderPath}final_merged.webm`, mergedBuffer, {
      //     contentType: "video/webm",
      //     upsert: true,
      //   });
      // if (uploadError) throw uploadError;

      // console.log('uploaded mergerd file',(Date.now()-tempTime)/1000)
      // tempTime = Date.now()

      // /* ----------------------------------------------------------
      //    6️⃣ Get public URL + save to Mongo
      // ---------------------------------------------------------- */
      // const { data: publicUrlData } = supabase.storage
      //   .from(BUCKET)
      //   .getPublicUrl(`${mergedFolderPath}final_merged.webm`);

      // await saveRecordingUrl(meetingId, userId, publicUrlData.publicUrl);

      // /* ----------------------------------------------------------
      //    7️⃣ Cleanup local directory
      // ---------------------------------------------------------- */
      // fs.rmSync(baseDir, { recursive: true, force: true });

      // console.log("✅ Merge complete →", publicUrlData.publicUrl);
      // console.log('Total time taken',(Date.now()-startTime)/1000)
      // return res.json({
      //   msg: "Merge complete",
      //   finalURL: publicUrlData.publicUrl,
      // });
      // })

      writeStream.on("finish", async () => {
        try {
          console.log(`merged all the chunks ${userId}`, (Date.now() - tempTime) / 1000);
          tempTime = Date.now();
      
          /* ----------------------------------------------------------
             5️⃣ Upload merged file to Supabase
          ---------------------------------------------------------- */
          const mergedBuffer = fs.readFileSync(outputPath);
      
          const { error: uploadError } = await supabase.storage
            .from(BUCKET)
            .upload(`${mergedFolderPath}final_merged.webm`, mergedBuffer, {
              contentType: "video/webm",
              upsert: true,
            });
      
          if (uploadError) throw uploadError;
      
          console.log(`uploaded merged file ${userId}`, (Date.now() - tempTime) / 1000);
          tempTime = Date.now();
      
          /* ----------------------------------------------------------
             6️⃣ Get public URL + save to Mongo
          ---------------------------------------------------------- */
          const { data: publicUrlData } = supabase.storage
            .from(BUCKET)
            .getPublicUrl(`${mergedFolderPath}final_merged.webm`,{download:`${req.userData.name}_${attempt}.webm`});
      
          await saveRecordingUrl(meetingId, userId, publicUrlData.publicUrl);
      
          /* ----------------------------------------------------------
             7️⃣ Cleanup local directory
          ---------------------------------------------------------- */
          fs.rmSync(baseDir, { recursive: true, force: true });
      
          console.log(`✅ Merge complete ${userId}→`, publicUrlData.publicUrl);
          console.log(`Total time taken ${userId}`, (Date.now() - startTime) / 1000);
      
          return res.json({
            msg: "Merge complete",
            finalURL: publicUrlData.publicUrl,
          });
      
        } catch (err) {
          console.error("❌ Error after writeStream finished:", err);
          return res.status(500).json({
            msg: "Error after merging file",
            error: err.message,
          });
        }
      });
      

    
    }
    else{

      const chunkPath = `${meetingId}/${userId}/${attempt}/chunks/chunk_${id}.webm`;
    
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(chunkPath, req.body, {
          contentType: "video/webm",
          upsert : true
        });
    
      if (uploadError) throw uploadError;
    
      console.log(`📤 Uploaded chunk ${id} → ${chunkPath}`);
      res.json({ msg: `Chunk ${id} uploaded successfully` });
    }

} catch (err) {
  console.error("❌ uploadChunk error:", err);
  res.status(500).json({ msg: "Server error", error: err.message });
}
})

protectedRoutes.post('/getRecordings', async (req, res) => {
  const { meetingId } = req.body;

  if (!meetingId) {
    return res.status(400).json({ msg: "Meeting ID is required" });
  }

  try {
    // 1️⃣ Get meeting description
    const meeting = await meetingModel.findById(meetingId).select('description');
    if (!meeting) {
      return res.status(404).json({ msg: "Meeting not found" });
    }

    // 2️⃣ Get all recordings linked to this meeting
    const recordings = await recordingModel.find({ meeting: meetingId }).select('urls user').populate('user', 'name');

    // console.log('unformatted recordings',recordings)

    // 3️⃣ Format the recordings
    const formattedRecordings = recordings.map((record) => ({
      user: record.user.name,
      urls: record.urls,
    }));

    const hasRecordings = formattedRecordings.length > 0;

    return res.json({
      description: meeting.description,
      recordings: hasRecordings ? formattedRecordings : [],
    });

  } catch (err) {
    console.error("❌ Error fetching meeting recordings:", err);
    return res.status(500).json({ msg: "Server error", error: err.message });
  }
});


protectedRoutes.post('/fetchParticipants',async (req,res)=>{
    const {name , meetingId , peerId} = req.body
    try{
      const meetingData = await meetingModel.findOneAndUpdate({id:meetingId},
        {$push : {
          participants:{
            name,
            peerId,
            recording:null
          }
        }},
       { projection : {'participants.name':1,'participants.peerId':1}}
      )
      res.json(meetingData.participants)
    }
    catch(err){
      console.log('error in fetching the participants',err)
    }
})

protectedRoutes.post('/upload',async (req,res)=>{
    const {name , meetingId , peerId} = req.body
    try{
      const meetingData = await meetingModel.findOneAndUpdate({id:meetingId},
        {$push : {
          participants:{
            name,
            peerId,
            recording:null
          }
        }},
       { projection : {'participants.name':1,'participants.peerId':1}}
      )
      res.json(meetingData.participants)
    }
    catch(err){
      console.log('error in fetching the participants',err)
    }
})

protectedRoutes.post('/validMeeting',async (req,res)=>{
    const { meetingId } = req.body
    try{
      let record = []
      if(meetingId && ObjectId.isValid(meetingId)){
        record = await meetingModel.find({_id:meetingId.trim()})
      }
      let valid = false
      let meetingObj = null
      if(record.length !== 0){
        valid = true
        meetingObj = record[0]
      }
      res.json({valid,meetingObj})
    }
    catch(err){
      console.log('error in fetching the meetingId',err)
    }
})

protectedRoutes.post('/createMeeting',async (req,res)=>{
  try{
    const user_id = req.userData.id
    const {description,startTime,endTime} = req.body
    if(!description || !startTime || !endTime){
      res.status(400).json({msg:'invalid body params'})
      return
    }
    const meeting = new meetingModel({description,startTime,endTime})
    let savedStatus  = await meeting.save()
    const meetingId = savedStatus._id
    const ups = await userModel.updateOne({_id:user_id},
      {
        $push : {
          meetingsCreated : meetingId
        }
      }
    )
    res.json({meetingId})
  }
  catch(err){
    res.status(500).json({'msg': 'unable to create meeting'})
    console.log('error occured in creating meeting',err)
  }
})

protectedRoutes.post('/deleteMeeting',async (req,res)=>{
  try{
    const user_id = req.userData.id
    const {meetingId} = req.body
    if(!meetingId){
      res.status(400).json({msg:'invalid meetingId'})
      return
    }
    await userModel.updateOne({_id:user_id},
      {
        $pull : {
          meetingsCreated : meetingId
        }
      }
    )
    await meetingModel.deleteOne({_id:meetingId})
    res.json({'msg': 'meeting deleted sucessfully'})
  }
  catch(err){
    res.status(500).json({'msg': 'unable to delete meeting'})
    console.log('error occured in deleting meeting',err)
  }
})

protectedRoutes.get('/fetchMeetings',async (req,res)=>{
  try{
    const user_id = req.userData.id
    const response = await userModel.find({_id:user_id}).select('meetingsCreated meetingsAttended')
    .populate('meetingsCreated', 'description startTime endTime')
    .populate('meetingsAttended', 'description startTime endTime')
    res.json(response[0])
  }
  catch(err){
    res.status(500).json({'msg': 'unable to create meeting'})
    console.log('error occured in creating meeting',err)
  }
})

protectedRoutes.get('/logout', (req, res) => {
  res.clearCookie('token', { httpOnly: true, sameSite: 'none', secure: true, });
  res.send({ message: 'Logged out successfully' });
});

protectedRoutes.get('/auth', (req, res) => {
  res.send(req.userData)
})

export function jwtAuth(req, res, next) {
  if (req.cookies["token"] == undefined) {
      res.status(401).send("unauthorized no token found")
      return
  }
  const token = req.cookies.token
  try {
      const decodeData = jwt.verify(token, process.env.JWT_SECRET)
      const data = {
          id: decodeData._id,
          name: decodeData.name,
          role: decodeData.role,
      }
      req.userData = data
      next()
  }
  catch (err) {
      console.log("error parsing token", err)
      res.status(401).send("unauthorized")
  }
}
//------------------------------------------------------------------------
//endpoitn for participant list

// GET participants of a specific meeting - test
publicRoutes.get('/participants/:meetingId', async (req, res) => {
  const { meetingId } = req.params;

  try {
    const meeting = await meetingModel
      .findOne({ id: meetingId })
      .populate('participants');  // ⬅️ Important fix

    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    res.json(meeting.participants); // now contains full participant objects
  } catch (err) {
    console.error('Error fetching participants:', err);
    res.status(500).json({ error: 'Failed to fetch participants' });
  }
});


publicRoutes.delete('/participants', async (req, res) => {
  const { meetingId, peerId } = req.body;

  if (!meetingId || !peerId) {
    return res.status(400).json({ error: 'meetingId and peerId are required' });
  }

  try {
    const participant = await participantModel.findOne({ peerId });
    if (!participant) {
      return res.status(404).json({ error: 'Participant not found' });
    }

    await meetingModel.findOneAndUpdate(
      { id: meetingId },
      { $pull: { participants: participant._id } }
    );

    // Optional: delete the participant document itself
    await participantModel.deleteOne({ _id: participant._id });

    res.json({ message: 'Participant removed successfully' });
  } catch (err) {
    console.error('Error removing participant:', err);
    res.status(500).json({ error: 'Failed to remove participant' });
  }
});


// DELETE all participants from a meeting
publicRoutes.delete('/participants/all', async (req, res) => {
  const { meetingId } = req.body;

  if (!meetingId) {
    return res.status(400).json({ error: 'meetingId is required' });
  }

  try {
    const updatedMeeting = await meetingModel.findOneAndUpdate(
      { id: meetingId },
      { $set: { participants: [] } },
      { new: true } // return the updated document
    );

    await participantModel.deleteMany({});


    if (!updatedMeeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    res.json({ message: 'All participants removed successfully', participants: updatedMeeting.participants });
  } catch (err) {
    console.error('Error removing all participants:', err);
    res.status(500).json({ error: 'Failed to remove participants' });
  }
});


  
  // const sampleAdmin = {
  //     name: "Admin",
  //     email: "admin@email.com",
  //     password: "12345",
  //     meetings: [
  //       {
  //         id: "a3b2c1d4-e5f6-7890-abcd-1234567890ef",  // UUID
  //         title: "Team Sync",
  //         startTime: new Date("2025-08-25T10:00:00Z"),
  //         endTime: new Date("2025-08-25T11:00:00Z"),
  //         participants: [
  //         ]
  //       },
  //     ]
  //   };

  // const sampleMeeting = {
  //   id: '8a589c45-3244-4011-96cd-dc8e285f1546', 
  //   title: 'Demo',
  //   startTime: new Date('2025-08-27T09:00:00Z'),
  //   endTime: new Date('2025-08-27T10:30:00Z'),
  // }
  // async function test(){
  //     const res = new meetingModel(sampleMeeting).save()
  //     console.log(res)
  //  }
   
  //  test()