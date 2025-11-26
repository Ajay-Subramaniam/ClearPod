import express from 'express'
import { meetingModel, userModel, recordingModel } from './mongooseModel.js'
import zod from 'zod'
import jwt from 'jsonwebtoken'
import { incrementRecordingCount, saveRecordingUrl } from "./dbOperations.js"
import 'dotenv/config'
import path from 'path';
import fs from 'fs';
import { createClient } from "@supabase/supabase-js";
import mongoose from 'mongoose';
const ObjectId = mongoose.Types.ObjectId;

export const publicRoutes = express.Router()
export const protectedRoutes = express.Router()
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
const BUCKET = process.env.SUPABASE_BUCKET;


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
  const name = req.userData.name
  try{


    if (!req.body || req.body.length === 0) {
      let startTime,tempTime;
      tempTime = startTime = Date.now()
      console.log(`⚡ Null chunk received — triggering merge for user :${userId}-${name}`);

      // Supabase paths
      const chunksFolderPath = `${meetingId}/${userId}/${attempt}/chunks/`;
      const mergedFolderPath = `${meetingId}/${userId}/${attempt}/merged/`;

      // Base local temp directories
      const baseDir = path.join("temp_merge", meetingId, userId, attempt);
      const chunksDir = path.join(baseDir, "chunks");
      const mergedDir = path.join(baseDir, "merged");
      const listFile = path.join(baseDir, "list.txt");

      // Create folders
      fs.mkdirSync(chunksDir, { recursive: true });
      fs.mkdirSync(mergedDir, { recursive: true });

      console.log(`file path created in server ${userId}-${name}`,(Date.now()-tempTime)/1000)
      tempTime = Date.now()

      // List all chunks from Supabase
      const { data: files, error: listError } = await supabase.storage
        .from(BUCKET)
        .list(chunksFolderPath);

      if (listError) throw listError;
      if (!files || files.length === 0)
        return res.status(400).json({ msg: "No chunks found for merging" });

      console.log(`Fetched the list of chunks available ${userId}-${name}`,(Date.now()-tempTime)/1000)
      tempTime = Date.now()

      //  Download all chunks 
      const localFiles = [];
      for (const file of files) {
        const { data, error: downloadError } = await supabase.storage
          .from(BUCKET)
          .download(`${chunksFolderPath}${file.name}`);
        if (downloadError) throw downloadError;

        const localPath = path.join(chunksDir, file.name);
        const buffer = Buffer.from(await data.arrayBuffer());
        fs.writeFileSync(localPath, buffer);
        localFiles.push(localPath);
      }

      console.log(`Downloaded all the chunks ${userId}-${name}`,(Date.now()-tempTime)/1000)
      tempTime = Date.now()

      // Sort files by chunk index
      localFiles.sort((a, b) => {
        const n1 = parseInt(a.match(/chunk_(\d+)/)?.[1] || 0);
        const n2 = parseInt(b.match(/chunk_(\d+)/)?.[1] || 0);
        return n1 - n2;
      });


        //  merge chunks
      const outputPath = path.join(mergedDir, "final_merged.webm");

       const writeStream = fs.createWriteStream(outputPath);
          
       localFiles.forEach((chunkFile) => {
            const chunkData = fs.readFileSync(chunkFile);
            writeStream.write(chunkData);
          });
          
      writeStream.end();

      writeStream.on("finish", async () => {
        try {
          console.log(`merged all the chunks ${userId}-${name}`, (Date.now() - tempTime) / 1000);
          tempTime = Date.now();
      
            // Upload merged file to Supabase
          const mergedBuffer = fs.readFileSync(outputPath);
      
          const { error: uploadError } = await supabase.storage
            .from(BUCKET)
            .upload(`${mergedFolderPath}final_merged.webm`, mergedBuffer, {
              contentType: "video/webm",
              upsert: true,
            });
      
          if (uploadError) throw uploadError;
      
          console.log(`uploaded merged file ${userId}-${name}`, (Date.now() - tempTime) / 1000);
          tempTime = Date.now();
      
          // Get public URL + save to Mongo
          const { data: publicUrlData } = supabase.storage
            .from(BUCKET)
            .getPublicUrl(`${mergedFolderPath}final_merged.webm`,{download:`${req.userData.name}_${attempt}.webm`});
      
          await saveRecordingUrl(meetingId, userId, publicUrlData.publicUrl);
      
          // Cleanup local directory
          fs.rmSync(baseDir, { recursive: true, force: true });
      
          console.log(` Merge complete ${userId}-${name}→`, publicUrlData.publicUrl);
          console.log(`Total time taken ${userId}-${name}`, (Date.now() - startTime) / 1000);
      
          return res.json({
            msg: "Merge complete",
            finalURL: publicUrlData.publicUrl,
          });
      
        } catch (err) {
          console.error(" Error after writeStream finished:", err);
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
    const meeting = await meetingModel.findById(meetingId).select('description');
    if (!meeting) {
      return res.status(404).json({ msg: "Meeting not found" });
    }

    const recordings = await recordingModel.find({ meeting: meetingId }).select('urls user').populate('user', 'name');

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

protectedRoutes.post('/addAttendedMeeting',async (req,res)=>{
  try{
    const meetingId = req.body.meetingId
    const user_id = req.userData.id
    await userModel.updateOne(
      {_id:user_id,
        meetingsCreated: { $ne: meetingId }
      },
      {$addToSet : {meetingsAttended : meetingId }}
    )
    res.json({msg : "added in meeting attended"})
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