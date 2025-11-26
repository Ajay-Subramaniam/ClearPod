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
        })

        socket.on('audio',(audio)=>{
            updateAudio(userId,audio)
            io.to(meetingId).emit('audio',peerId,audio)
        })
        
        socket.on('video',(video)=>{
            updateVideo(userId,video)
            io.to(meetingId).emit('video',peerId,video)
        })

        socket.on('fetch-participants',async (userId,meetingId)=>{
            const meetingObj = await addAndFetchParticipant(userId,meetingId)
            socket.emit('fetch-participants',meetingObj.participants)
        })
        
        socket.on('start-record',async ()=>{
            updateRecordingStatus(meetingId,true)
            noOfAttempt = await incrementRecordingCount(meetingId)
            io.to(meetingId).emit('start-record',noOfAttempt)
        })
        
        socket.on('stop-record',()=>{
            updateRecordingStatus(meetingId,false)
            io.to(meetingId).emit('stop-record')
        })
        
        socket.on('pause-record',()=>{
            updateRecordingStatus(meetingId,false)
            io.to(meetingId).emit('pause-record')
        })
        
        socket.on('resume-record',async ()=>{
            updateRecordingStatus(meetingId,true)
            io.to(meetingId).emit('resume-record',noOfAttempt)
        })

        socket.on('disconnect', async () => {
            console.log('inside disconnect')
            removeParticipant(userId,meetingId)
            updatePeerId(userId,null)
        })
    })

}