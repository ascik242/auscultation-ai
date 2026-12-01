const fs = require('fs');
const path = require('path');

const dir = 'c:\\Users\\iMax\\Desktop\\api\\admin\\sounds';

const fileMap = {
    "1. Aortal.wav": "sound_1.wav",
    "2. Pulmonal.wav": "sound_2.wav",
    "3. Erb nuqtasi.wav": "sound_3.wav",
    "4. Trikuspidal.wav": "sound_4.wav",
    "5. Mitral.wav": "sound_5.wav"
};

fs.readdirSync(dir).forEach(file => {
    if (fileMap[file]) {
        fs.renameSync(path.join(dir, file), path.join(dir, fileMap[file]));
        console.log(`Renamed: ${file} -> ${fileMap[file]}`);
    }
});
