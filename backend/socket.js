import { meetingModel } from "./mongooseModel.js"
import { updatePeerId, removeParticipant, addAndFetchParticipant, updateAudio, updateVideo, updateRecordingStatus, incrementRecordingCount } from "./dbOperations.js"

export function socketHandlers(io) {
    // meetings schema : 
    // [meetingId]:{
    //                 recording : true/false,
    //                 recordAttempts : 0,
    //                 trackingAudioVideo : {
    //                     [peerId] : {
    //                         audio,
    //                         video
    //                     }
    //                 }
    //             }
    const meetings = {}
    io.on('connection', (socket) => {
        let meetingId = null
        let peerId = null
        let userId = null
        let noOfAttempt = 0
        socket.on('join-room', (uid,mid,pid,audio,video) => {
            console.log('inside join room socket')
            peerId = pid
            userId = uid
            meetingId = mid
            socket.join(meetingId)
            updatePeerId(userId,peerId)
            updateAudio(userId, audio)
            updateVideo(userId, video)
            socket.emit('join-ack')
            // if(!meetings[meetingId]){
            //     meetings[meetingId] = {
            //         recording :false ,
            //         recordAttempts : 0 ,
            //         trackingAudioVideo : {}
            //     }
            // }
            // meetings[meetingId].trackingAudioVideo[peerId] = {audio,video}
        })

        // socket.on('AV-status',()=>{
        //     const meetingId = socket.meetingId
        //     let trackingAudioVideo = meetings[meetingId].trackingAudioVideo
        //     socket.emit('AV-status',trackingAudioVideo)
        // })
        
        socket.on('audio',(audio)=>{
            updateAudio(userId,audio)
            io.to(meetingId).emit('audio',peerId,audio)
        //     const meetingId = meetingId
        //     let trackingAudioVideo = meetings[meetingId].trackingAudioVideo
        //     const peerId = socket.peerId
        //     trackingAudioVideo[peerId] = {
        //         ...trackingAudioVideo[peerId],
        //         audio
        //     }
        // console.log('ts',trackingAudioVideo)
        //     socket.to(socket.meetingId).emit('audio',peerId,audio)
        })
        
        socket.on('video',(video)=>{
            updateVideo(userId,video)
            io.to(meetingId).emit('video',peerId,video)
            // const meetingId = socket.meetingId
            // let trackingAudioVideo = meetings[meetingId].trackingAudioVideo
            // const peerId = socket.peerId
            // trackingAudioVideo[peerId] = {
            //     ...trackingAudioVideo[peerId],
            //     video
            // }
            // socket.to(socket.meetingId).emit('video',peerId,video)
        })

        socket.on('fetch-participants',async (userId,meetingId)=>{
            const meetingObj = await addAndFetchParticipant(userId,meetingId)
            socket.emit('fetch-participants',meetingObj.participants)
            // const meeting = await meetingModel
            //     .findOne({ id: meetingId })
            //     .populate('participants','name peerId')
            // socket.emit('fetch-participants',meeting.participants)

            // const participant = new participantModel({name,peerId})
            // const res = await participant.save()
            // const participantObjectId = res._id
            // socket.participantObjectId = participantObjectId
            // await meetingModel.findOneAndUpdate(
            //     {id:meetingId},
            //     {$push:{
            //         participants : participantObjectId
            //     }}
            // )
        })
        
        socket.on('start-record',async ()=>{
            updateRecordingStatus(meetingId,true)
            noOfAttempt = await incrementRecordingCount(meetingId)
            io.to(meetingId).emit('start-record',noOfAttempt)
            // meetings[socket.meetingId].recording = true
            // meetings[socket.meetingId].recordAttempts++
            // const attempt = meetings[socket.meetingId].recordAttempts
            // io.to(socket.meetingId).emit('start-record',attempt)
        })
        
        socket.on('stop-record',()=>{
            updateRecordingStatus(meetingId,false)
            io.to(meetingId).emit('stop-record')
            // meetings[socket.meetingId].recording = false
            // io.to(socket.meetingId).emit('stop-record')
        })
        
        socket.on('pause-record',()=>{
            updateRecordingStatus(meetingId,false)
            io.to(meetingId).emit('pause-record')
            // meetings[socket.meetingId].recording = false
            // io.to(socket.meetingId).emit('pause-record')
        })
        
        socket.on('resume-record',async ()=>{
            updateRecordingStatus(meetingId,true)
            io.to(meetingId).emit('resume-record',noOfAttempt)
            // const attempt = meetings[socket.meetingId].recordAttempts
            // meetings[socket.meetingId].recording = true
            // io.to(socket.meetingId).emit('resume-record',attempt)
        })

        socket.on('disconnect', async () => {
            console.log('inside disconnect')
            removeParticipant(userId,meetingId)
            updatePeerId(userId,null)
            // const meetingId = socket.meetingId
            // console.log('meetings',meetings)
            // let trackingAudioVideo = meetings[meetingId].trackingAudioVideo
            // const peerId = socket.peerId
            // try {
            //     await meetingModel.findOneAndUpdate(
            //         { id: meetingId },
            //         {
            //             $pull: {
            //                 participants:  socket.participantObjectId 
            //             }
            //         },
            //     );
            //     await participantModel.deleteOne({peerId})
            //     socket.to(meetingId).emit('removeParticipant',peerId)
            //     delete trackingAudioVideo[peerId]

            // } catch (err) {
            //     console.log('Error removing participant:', err);
            // }

        })
    })

}