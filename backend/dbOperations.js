import { userModel, meetingModel, recordingModel } from "./mongooseModel.js";

//update peerId 
export async function updatePeerId(userId,peerId){
    try {
        await userModel.updateOne({_id:userId},{ $set: { peerId } })
    } catch (err) {
        console.log('unable to update the peerId',err)
    }
}

//metting id valid/invalid

//add current & fetch the existing participants
export async function addAndFetchParticipant(userId,meetingId){
    try {
        const result = await meetingModel.findOneAndUpdate({_id:meetingId},{ $push: { participants : userId } },{projection : {participants:1}}).populate('participants', 'name peerId audio video -_id')
        return result
    } catch (err) {
        console.log('unable to add and fetch the participants',err)
    }
}

//add new participants in the meeting - no lonnger required
// export async function addParticipant(userId,meetingId){
//     try {
//         await meetingModel.updateOne({_id:meetingId},{ $push: { participants : userId } })
//     } catch (err) {
//         console.log('unable to add the participants',err)
//     }
// } 

//remove participant in the meeting 
export async function removeParticipant(userId,meetingId){
    try {
        await meetingModel.updateOne({_id:meetingId},{ $pull: { participants : userId } })
    } catch (err) {
        console.log('unable to remove the participants',err)
    }
}

//update audio status
export async function updateAudio(userId,audio){
    try {
        await userModel.updateOne({_id:userId},{ audio })
    } catch (err) {
        console.log('unable to update the  audio of participant',err)
    }
}

//update video status
export async function updateVideo(userId,video){
    try {
        await userModel.updateOne({_id:userId},{ video })
    } catch (err) {
        console.log('unable to update the  video of participant',err)
    }
}

//update the recording status 
export async function updateRecordingStatus(meetingId,recordingStatus){
    try {
        await meetingModel.updateOne({_id:meetingId},{ recordingStatus })
    } catch (err) {
        console.log('unable to update the recording status of participant',err)
    }
}

//update the recording count
export async function incrementRecordingCount(meetingId){
    console.log('meetingId',meetingId)
    try {
        const result = await meetingModel.findOneAndUpdate({ _id: meetingId },
            { $inc: { recordingAttempts: 1 } },
             { new: true });
        return result.recordingAttempts
    } catch (err) {
        console.log('unable to update the recording count of participant',err)
    }
}

export async function saveRecordingUrl(meetingId, userId, finalUrl) {
  try {
    const updated = await recordingModel.findOneAndUpdate(
      { meeting: meetingId, user: userId },           
      {
        $push: { urls: finalUrl },                    
        $setOnInsert: { meeting: meetingId, user: userId }
      },
      {
        new: true,   
        upsert: true 
      }
    );

    console.log('✅ Recording record updated/created:', updated._id);
    return updated;
  } catch (err) {
    console.error('❌ Error saving recording URL:', err);
    throw err;
  }
}


//fetch recording attempt
// export async function fetchRecordingCount(meetingId){
//     try {
//         const result = await meetingModel.findOne({ _id: meetingId });
//         return result.recordingAttempts
//     } catch (err) {
//         console.log('unable to fetch the recording count of participant',err)
//     }
// }

// -------------------------------------------------------
