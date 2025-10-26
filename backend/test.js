// import { exec } from 'child_process'
// import path from 'path';


// async function test(){

//     const baseDir = path.join("temp_merge",'68ca58c6fecf38cd467bb2b2', '68c7f986ef5bd0ef28ddcb7e',  '52');
//     const chunksDir = path.join(baseDir, "chunks");
//     const mergedDir = path.join(baseDir, "test");
//     const listFile = path.join(baseDir, "list.txt");
//     const outputPath = path.join(mergedDir, "test_merged.webm");

//     // await new Promise((resolve, reject) => {
//     //   exec(
//     //     `ffmpeg -f concat -safe 0 -fflags +genpts -i "${listFile}" -c copy "${outputPath}"`,
//     //     (err, stdout, stderr) => {
//     //       if (err) {
//     //         console.error("❌ FFmpeg merge error:", stderr);
//     //         reject(err);
//     //       } else {
//     //         console.log("✅ FFmpeg merge completed successfully",stdout);
//     //         resolve();
//     //       }
//     //     }
//     //   );
//     // });
    
// }


//   test()



import fs from 'fs';
import { exec,spawn } from 'child_process'
import path from 'path';

async function mergeWebMChunks(chunkFiles) {
  return new Promise((resolve, reject) => {
    // Sort chunks by index
    const sortedChunks = chunkFiles.sort((a, b) => {
      const aNum = parseInt(a.match(/chunk_(\d+)\.webm/)[1]);
      const bNum = parseInt(b.match(/chunk_(\d+)\.webm/)[1]);
      return aNum - bNum;
    });

        const baseDir = path.join("temp_merge",'68ca58c6fecf38cd467bb2b2', '68c7f986ef5bd0ef28ddcb7e',  '52');
    const chunksDir = path.join(baseDir, "chunks");
    const mergedDir = path.join(baseDir, "test");
    const listFile = path.join(baseDir, "list.txt");
    const outputPath = path.join(mergedDir, "test_merged.webm");

    // Method 1: Simple concatenation (works for WebM)
    const writeStream = fs.createWriteStream(outputPath);
    
    sortedChunks.forEach((chunkFile, index) => {
      const chunkData = fs.readFileSync(chunkFile);
      writeStream.write(chunkData);
    });
    
    writeStream.end(() => {
      console.log('WebM chunks concatenated successfully');
      
      // Optional: Validate and fix the merged file
    //   validateWebMFile(outputPath)
    //     .then(resolve)
    //     .catch(reject);
    });
  });
}

async function validateWebMFile(filePath) {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn('ffmpeg', [
      '-y', // Overwrite output file
      '-i', filePath,
      '-c', 'copy',
      '-f', 'webm',
      `${filePath}.validated.webm`
    ]);
    
    ffmpeg.on('close', (code) => {
      console.log('inside ffpmeg. close ',code)
      if (code === 0) {
        // Replace original with validated version
        fs.renameSync(`${filePath}.validated.webm`, filePath);
        resolve();
      } else {
        reject(new Error(`FFmpeg validation failed with code ${code}`));
      }
    });
  });
}

const chunkFiles = [
  'C:\\Users\\HP\\Desktop\\projects\\clearPod\\backend\\temp_merge\\68ca58c6fecf38cd467bb2b2\\68c7f986ef5bd0ef28ddcb7e\\52\\chunks\\chunk_44.webm',
  'C:\\Users\\HP\\Desktop\\projects\\clearPod\\backend\\temp_merge\\68ca58c6fecf38cd467bb2b2\\68c7f986ef5bd0ef28ddcb7e\\52\\chunks\\chunk_45.webm',
  'C:\\Users\\HP\\Desktop\\projects\\clearPod\\backend\\temp_merge\\68ca58c6fecf38cd467bb2b2\\68c7f986ef5bd0ef28ddcb7e\\52\\chunks\\chunk_46.webm',
  'C:\\Users\\HP\\Desktop\\projects\\clearPod\\backend\\temp_merge\\68ca58c6fecf38cd467bb2b2\\68c7f986ef5bd0ef28ddcb7e\\52\\chunks\\chunk_47.webm'
];


mergeWebMChunks(chunkFiles)

// module.exports = { mergeWebMChunks };