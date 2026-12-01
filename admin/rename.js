const fs = require('fs');
const path = require('path');

const dir = 'c:\\Users\\iMax\\Desktop\\api\\admin\\imtihon rejim';

const fileMap = {
    "Assalomu alaykum. Siz yurak auskultatsiyasi bo‘yicha amaliy imtihonni boshlayapsiz. Ushbu imtihonda yurakning beshta asosiy auskultatsiya nuqtasini to‘g‘ri aniqlang va fonendoskopni kerakli soh.wav": "start.wav",
    "Beshinchi topshiriq.Mitral, ya’ni yurak cho‘qqisi, auskultatsiya nuqtasini toping..wav": "task_5.wav",
    "Ikkinchi topshiriq. Pulmonal auskultatsiya nuqtasini toping..wav": "task_2.wav",
    "Imtihon yakunlandi. Natija talab darajasiga yetmadi. Yurak auskultatsiyasi nuqtalarining anatomik joylashuvini qayta takrorlash tavsiya etiladi..wav": "fail.wav",
    "Imtihon yakunlandi. Siz beshta topshiriqdan to‘rttasini to‘g‘ri bajardingiz. Bitta topshiriqda xatoga yo‘l qo‘yildi. Yakuniy natija sakson ball..wav": "score_80.wav",
    "Imtihon yakunlandi. Siz beshta topshiriqdan uchtasini to‘g‘ri bajardingiz. Uchta auskultatsiya nuqtasini to‘g‘ri aniqladingiz. Yakuniy natija oltmish ball..wav": "score_60.wav",
    "Tabriklaymiz. Siz beshta auskultatsiya nuqtasining barchasini to‘g‘ri aniqladingiz. Natija besh ta to‘g‘ri javobdan beshtasi. Yakuniy natija yuz ball. Amaliy topshiriq muvaffaqiyatli bajarildi..wav": "score_100.wav",
    "To‘g‘ri. Aortal auskultatsiya nuqtasi to‘g‘ri topildi. Birinchi topshiriq muvaffaqiyatli bajarildi..wav": "correct_1.wav",
    "To‘g‘ri. Erb nuqtasi to‘g‘ri aniqlandi. Uchinchi topshiriq muvaffaqiyatli bajarildi..wav": "correct_3.wav",
    "To‘g‘ri. Mitral auskultatsiya nuqtasi, ya’ni yurak cho‘qqisi, to‘g‘ri topildi. Beshinchi topshiriq muvaffaqiyatli bajarildi..wav": "correct_5.wav",
    "To‘g‘ri. Pulmonal auskultatsiya nuqtasi to‘g‘ri topildi. Ikkinchi topshiriq muvaffaqiyatli bajarildi..wav": "correct_2.wav",
    "To‘g‘ri. Trikuspidal auskultatsiya nuqtasi to‘g‘ri topildi. To‘rtinchi topshiriq muvaffaqiyatli bajarildi..wav": "correct_4.wav",
    "To‘rtinchi topshiriq. Trikuspidal auskultatsiya nuqtasini toping..wav": "task_4.wav",
    "Uchinchi topshiriq. Erb nuqtasini toping..wav": "task_3.wav",
    "Xato. Fonendoskop noto‘g‘ri joylashtirilgan. Aortal nuqta ikkinchi qovurg‘alar oralig‘ida, sternumning o‘ng chetida joylashadi. Qaytadan urinib ko‘ring..wav": "wrong_1.wav",
    "Xato. Fonendoskop noto‘g‘ri joylashtirilgan. Erb nuqtasi uchinchi qovurg‘alar oralig‘ida, sternumning chap chetida joylashadi. Qaytadan urinib ko‘ring..wav": "wrong_3.wav",
    "Xato. Fonendoskop noto‘g‘ri joylashtirilgan. Mitral nuqta beshinchi qovurg‘alar oralig‘ida, chap o‘rta o‘mrov chizig‘i bo‘ylab, yurak cho‘qqisi sohasida joylashadi. Qaytadan urinib ko‘ring..wav": "wrong_5.wav",
    "Xato. Fonendoskop noto‘g‘ri joylashtirilgan. Pulmonal nuqta ikkinchi qovurg‘alar oralig‘ida, sternumning chap chetida joylashadi. Qaytadan urinib ko‘ring..wav": "wrong_2.wav",
    "Xato. Fonendoskop noto‘g‘ri joylashtirilgan. Trikuspidal nuqta to‘rtinchi yoki beshinchi qovurg‘alar oralig‘ida, chap pastki sternal chetga yaqin joylashadi. Qaytadan urinib ko‘ring..wav": "wrong_4.wav"
};

fs.readdirSync(dir).forEach(file => {
    if (fileMap[file]) {
        fs.renameSync(path.join(dir, file), path.join(dir, fileMap[file]));
        console.log(`Renamed: ${file} -> ${fileMap[file]}`);
    }
});
