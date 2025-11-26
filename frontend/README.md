

# ClearPod

ClearPod is a video-conferencing / podcast-style application that records each participant’s video locally in the browser — then uploads chunks to a backend which stitches them into a high-quality, synchronized final video. This ensures that even if network quality fluctuates during the call, the recorded output remains high-quality (since it was captured locally, not just relying on streamed video).

🔗 **Live App:** [ClearPod on Render](https://clearpod-frontend.onrender.com)  
> ⚠️ Note: Since the app is hosted on Render free tier, the server may take up to **1 minute to wake up**
---

## 🛠️ Tech Stack  
- **Frontend:** React, Material-UI (MUI), Socket.IO Client, IndexDB  
- **Backend:** Node.js, Express, Socket.IO  
- **Database:** MongoDB  

---