//todo chaneg the connection type to 4g
import API from '../apiConfig';
const TIME_SLICE = import.meta.env.VITE_RECORD_TIME_SLICE
const expoDelay = TIME_SLICE
let db = null;
const STORE_NAME = "MeetingRecordings" 
let currentUserId = null;
let networkCheck = null
let totalChunksNeedToBeUploaded = 0
let uploaded =0 
let isProcessing =  false

export function openDB() {
  console.log('⚠ inside opendb')
  return new Promise((resolve, reject) => {
    if(db)resolve()
    console.log('before indexdb.open')
    const request = indexedDB.open("ClearPod", 1);
    console.log('after indexdb.open')

    request.onupgradeneeded = () => {
      console.log('inside onupgradeneeded')
      db = request.result
      db.createObjectStore(STORE_NAME, {
        keyPath: 'id',
        autoIncrement: true
      });
    };

    request.onsuccess = () =>{
      console.log('inside onsuccess')
      db = request.result
      resolve()
    }
    
    request.onerror = (event) => {
      console.log('inside onerror')
      reject(event.target.error);
    };
  });
}

export function saveRecording( meetingId, userId, attempt, chunk ) {
  console.log('⚠ inside saveRecording')
  return new Promise((resolve, reject) => {
    if (!db) {
      reject("DB not initialized");
      return;
    }

    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);

    const record = { meetingId, userId, attempt, chunk };
    const request = store.add(record);

    request.onsuccess = () => {
      console.log("Recording saved successfully");
      resolve();
    };

    request.onerror = (event) => {
      console.error("Error saving recording:", event.target.error);
      reject(event.target.error);
    };
  });
}

// Get next record for this user
function getNextRecord(currentUserId) {
  console.log('⚠ inside getNextRecord')

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.openCursor();

    request.onsuccess = (event) => {
      const cursor = event.target.result;
      console.log('cursor inside the indexdb',cursor)
      if (cursor) {
        const record = cursor.value;
        if (record.userId === currentUserId) {
          resolve(record);
        } else {
          cursor.continue();
        }
      } else {
        resolve(null); // No record found
      }
    };

    request.onerror = (event) => {
      reject(event.target.error);
    };
  });
}

// Delete uploaded record
function deleteRecord(id) {
  console.log('⚠ inside deleteRecord')

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = (event) => reject(event.target.error);
  });
}

// Upload record to backend
async function uploadRecordToAPI(record) {
  console.log('⚠ inside uploadRecordToAPI')

  // const formData = new FormData();
  // formData.append('meetingId', record.meetingId);
  // formData.append('userId', record.userId);
  // formData.append('attempt', record.attempt);
  // if(record.chunk){
  //   console.log('inside indexdb type of record.chunk',typeof record.chunk)
  //   formData.append('chunk', record.chunk, `${record.id}.webm`);
  // }
  // else{
  //   formData.append('chunk', record.chunk);
  // }

  // const response = await fetch(API.UPLOAD_CHUNKS, {
  //   method: 'POST',
  //   body: formData,
  //   credentials: 'include'
  // });

  // if (!response.ok) {
  //   throw new Error(`Upload failed record:${record}`);
  // }

  // let closeSignal = false

  // if(!record.chunk){
  //   closeSignal = true
  // }

  const meetingId = record.meetingId
  const userId = record.userId
  const attempt = record.attempt
  const id = record.id

  const queryParams = new URLSearchParams({
    meetingId,
    userId,
    attempt,
    id,
  }).toString();

  const url = `${API.UPLOAD_CHUNKS}?${queryParams}`;

  const response = await fetch(url, {
    method: 'POST',
    body: record.chunk, 
    credentials: 'include',
    headers: {
      'Content-Type': 'video/webm'  
    }
  })

  if (!response.ok) {
    throw new Error(`Upload failed for record: meetingId=${meetingId}, userId=${userId}, attempt=${attempt}, id=${id}`);
  }

}

// Main loop
async function processRecords(setProgress=null,setError=null) {
  console.log('⚠ inside process Records')
  while(true){
    console.warn('while loop running .....')
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (networkCheck && connection?.effectiveType && connection?.effectiveType !== '4g'){
      console.log(`current conneciton is ${connection?.effectiveType} not 4g retrying after ${TIME_SLICE}`)
      break
    }
    try {
      const record = await getNextRecord(currentUserId);
      console.log('record from the getNextRecord',record)
      if (record) {
        if(record.chunk==null){
          console.warn('null chunk is going to be uploaded')
        }
        await uploadRecordToAPI(record);
        await deleteRecord(record.id);

        //for the case of data sync
        if(!networkCheck){
          uploaded++
          // postMessage({
          //   type: 'sync-progress',
          //   percent: Math.round((uploaded / totalChunksNeedToBeUploaded) * 100),
          // });
          setProgress(Math.round((uploaded / totalChunksNeedToBeUploaded) * 100))
        }
      }
      else{
        //no records found
        console.warn('no records found breakign the process records loop')
        // isProcessing = false
        if(setProgress){
          setProgress(100)
        }
        break
      }
    } catch (err) {
      console.error('Worker upload error:', err);
      // postMessage({
      //   type: 'sync-error',
      //   error: err.name + " " + err.message
      // })
      // isProcessing = false
      if(setError){
        setError(err.name + " " + err.message)
      }
      break
    }
  
  }
}

onmessage = async (e) => {
  
  if(e.data?.type === 'save-to-indexdb-upload-to-backend' || e.data?.type === 'sync'){
    currentUserId = e.data.userId;
    console.error('invoking openDB() @ indexdb.js',e)
    await openDB();
    if (e.data.type === 'save-to-indexdb-upload-to-backend') {
      await saveRecording( e.data.meetingId, e.data.userId, e.data.attempt, e.data.chunk )
      networkCheck = true
    }
    // if (e.data.type === 'parallelUpload') {
    //   if(isProcessing) return
    //   console.warn('parallelUpload is triggered')
    //   networkCheck = true
    // }
    if (e.data.type === 'sync') {
      console.warn('sync is triggered')
      totalChunksNeedToBeUploaded = await countRecordsForUser(currentUserId)
      networkCheck = false
    }
    if(isProcessing) return
    isProcessing = true
    await processRecords();
    isProcessing = false
  }
};

export async function saveFilesAndUploadToBackend(meetingId, userId, attempt, chunk){
  currentUserId = userId
  // console.error('invoking openDB() @ indexdb.js',e)
    await openDB();
    await saveRecording( meetingId, userId, attempt, chunk )
    networkCheck = true
    if(isProcessing) return
    isProcessing = true
    await processRecords();
    isProcessing = false
}

export async function uploadToBackend(userId,setProgress,setError){
  currentUserId = userId;
    // console.error('invoking openDB() @ indexdb.js',e)
    await openDB();
    console.warn('sync is triggered')
    totalChunksNeedToBeUploaded = await countRecordsForUser(currentUserId)
    networkCheck = false
    // if(isProcessing) return
    // isProcessing = true
    await processRecords(setProgress,setError);
    // isProcessing = false
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function countRecordsForUser(userId) {
  console.log('⚠ inside countRecordsForUser')

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    let total = 0;

    const request = store.openCursor();

    request.onsuccess = (event) => {
      const cursor = event.target.result;
      if (cursor) {
        if (cursor.value.userId === userId) total++;
        cursor.continue();
      } else {
        resolve(total);
      }
    };

    request.onerror = (event) => reject(event.target.error);
  });
}


