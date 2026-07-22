require("dotenv").config({
  path: require("path").join(__dirname, "../.env"),
});

const express = require("express");
const cors = require("cors");
const OpenAI = require("openai");
const multer = require("multer");
const { PDFParse } = require("pdf-parse");

const app = express();
const PORT = 3000;

const upload = multer({
  storage: multer.memoryStorage(),

limits: {
  fileSize: 25 * 1024 * 1024,
},

  fileFilter: (req, file, callback) => {
    if (file.mimetype !== "application/pdf") {
      return callback(
        new Error("Sadece PDF dosyası yükleyebilirsin.")
      );
    }

    callback(null, true);
  },
});

app.use(cors());
app.use(express.json({ limit: "15mb" }));

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/* -------------------------------------------------
   SUNUCU KONTROLÜ
------------------------------------------------- */

app.get("/", (req, res) => {
  return res.json({
    message: "AI Study sunucusu çalışıyor.",
  });
});

/* -------------------------------------------------
   AI SORU ÇÖZME
------------------------------------------------- */

app.post("/ask", async (req, res) => {
  try {
    const { question, imageBase64 } = req.body;

    const cleanQuestion =
      typeof question === "string"
        ? question.trim()
        : "";

    if (!cleanQuestion && !imageBase64) {
      return res.status(400).json({
        error: "Lütfen bir soru yaz veya fotoğraf seç.",
      });
    }

    const content = [];

    content.push({
      type: "input_text",
      text:
        cleanQuestion ||
        "Bu fotoğraftaki soruyu dikkatlice oku. Soruyu Türkçe, doğru ve anlaşılır şekilde çöz.",
    });

    if (imageBase64) {
      content.push({
        type: "input_image",
        image_url: `data:image/jpeg;base64,${imageBase64}`,
      });
    }

    const response = await openai.responses.create({
      model: "gpt-4.1-mini",

      instructions:
        "Türkçe cevap ver. Soruyu doğru ve anlaşılır şekilde çöz. " +
        "Basit sorularda kısa cevap ver. Gerekirse en fazla 5 kısa adım kullan. " +
        "Markdown yıldızları kullanma.",

      input: [
        {
          role: "user",
          content,
        },
      ],

      max_output_tokens: 500,
    });

    return res.json({
      answer:
        response.output_text ||
        "Cevap üretilemedi.",
    });
  } catch (error) {
    console.error(
      "OpenAI soru çözme hatası:",
      error
    );

    return res.status(500).json({
      error:
        error?.message ||
        "Yapay zekâ cevabı alınamadı.",
    });
  }
});

/* -------------------------------------------------
   KONUYA GÖRE AI QUIZ OLUŞTURMA
------------------------------------------------- */

app.post("/quiz", async (req, res) => {
  try {
    const { topic } = req.body;

    const cleanTopic =
      typeof topic === "string"
        ? topic.trim()
        : "";

    if (!cleanTopic) {
      return res.status(400).json({
        error: "Lütfen quiz konusu yaz.",
      });
    }

    const quizPrompt = `
"${cleanTopic}" konusu hakkında 5 soruluk Türkçe çoktan seçmeli bir quiz hazırla.

Yalnızca aşağıdaki JSON biçiminde cevap ver:

{
  "questions": [
    {
      "question": "Soru metni",
      "options": [
        "Birinci seçenek",
        "İkinci seçenek",
        "Üçüncü seçenek",
        "Dördüncü seçenek"
      ],
      "correctAnswer": 0,
      "explanation": "Doğru cevabın kısa açıklaması"
    }
  ]
}

Kurallar:
- Tam olarak 5 soru üret.
- Her soruda tam olarak 4 seçenek olsun.
- correctAnswer, doğru seçeneğin 0 ile 3 arasındaki sıra numarası olsun.
- Sorular birbirinden farklı olsun.
- Açıklamalar kısa ve anlaşılır olsun.
- JSON dışında hiçbir yazı yazma.
`;

    const response = await openai.responses.create({
      model: "gpt-4.1-mini",

      instructions:
        "Türkçe quiz hazırla. Yalnızca geçerli JSON üret. " +
        "Markdown, açıklama veya kod bloğu kullanma.",

      input: quizPrompt,

      max_output_tokens: 1600,
    });

    const rawText = response.output_text || "";

    const cleanedText = rawText
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    let parsedQuiz;

    try {
      parsedQuiz = JSON.parse(cleanedText);
    } catch (parseError) {
      console.error(
        "Quiz JSON parse hatası:",
        cleanedText
      );

      return res.status(500).json({
        error:
          "Quiz hazırlanırken biçim hatası oluştu. Tekrar dene.",
      });
    }

    if (
      !parsedQuiz ||
      !Array.isArray(parsedQuiz.questions)
    ) {
      return res.status(500).json({
        error: "Quiz verisi geçersiz geldi.",
      });
    }

    const validQuestions =
      parsedQuiz.questions
        .filter((item) => {
          return (
            item &&
            typeof item.question === "string" &&
            Array.isArray(item.options) &&
            item.options.length === 4 &&
            item.options.every(
              (option) =>
                typeof option === "string"
            ) &&
            Number.isInteger(
              item.correctAnswer
            ) &&
            item.correctAnswer >= 0 &&
            item.correctAnswer <= 3 &&
            typeof item.explanation ===
              "string"
          );
        })
        .slice(0, 5);

    if (validQuestions.length !== 5) {
      return res.status(500).json({
        error:
          "Quiz eksik hazırlandı. Lütfen tekrar dene.",
      });
    }

    return res.json({
      questions: validQuestions,
    });
  } catch (error) {
    console.error("OpenAI quiz hatası:", error);

    return res.status(500).json({
      error:
        error?.message ||
        "Quiz oluşturulamadı.",
    });
  }
});

/* -------------------------------------------------
   AI DERS ASİSTANI
------------------------------------------------- */

app.post("/assistant", async (req, res) => {
  try {
    const { message, history } = req.body;

    const cleanMessage =
      typeof message === "string"
        ? message.trim()
        : "";

    if (!cleanMessage) {
      return res.status(400).json({
        error: "Lütfen bir mesaj yaz.",
      });
    }

    const safeHistory = Array.isArray(history)
      ? history
          .filter((item) => {
            return (
              item &&
              typeof item.text === "string" &&
              (item.role === "user" ||
                item.role === "assistant")
            );
          })
          .slice(-10)
      : [];

    const lastHistoryItem =
      safeHistory[safeHistory.length - 1];

    const historyWithoutDuplicate =
      lastHistoryItem?.role === "user" &&
      lastHistoryItem.text.trim() ===
        cleanMessage
        ? safeHistory.slice(0, -1)
        : safeHistory;

    const conversationText =
      historyWithoutDuplicate.length > 0
        ? historyWithoutDuplicate
            .map((item) => {
              const speaker =
                item.role === "user"
                  ? "Öğrenci"
                  : "Öğretmen";

              return `${speaker}: ${item.text}`;
            })
            .join("\n")
        : "Önceki konuşma yok.";

    const assistantPrompt = `
Önceki konuşma:

${conversationText}

Öğrencinin yeni mesajı:

${cleanMessage}

Öğrenciye Türkçe, sade, doğru ve öğretici biçimde cevap ver.
`;

    const response = await openai.responses.create({
      model: "gpt-4.1-mini",

      instructions:
        "Sen sabırlı ve anlaşılır konuşan bir Türkçe ders öğretmenisin. " +
        "Öğrencinin seviyesine uygun cevap ver. " +
        "Konuyu basit ifadelerle açıkla. " +
        "Gerekirse kısa bir örnek kullan. " +
        "Gereksiz uzun cevap verme. " +
        "Markdown yıldızları kullanma.",

      input: assistantPrompt,

      max_output_tokens: 700,
    });

    return res.json({
      answer:
        response.output_text ||
        "Şu anda cevap oluşturamadım.",
    });
  } catch (error) {
    console.error(
      "AI ders asistanı hatası:",
      error
    );

    return res.status(500).json({
      error:
        error?.message ||
        "Ders asistanından cevap alınamadı.",
    });
  }
});

/* -------------------------------------------------
   PDF ÖZETLEME
------------------------------------------------- */

app.post(
  "/pdf-summary",
  upload.single("pdf"),
  async (req, res) => {
    let parser = null;

    try {
      if (!req.file) {
        return res.status(400).json({
          error:
            "Lütfen bir PDF dosyası seç.",
        });
      }

      parser = new PDFParse({
        data: req.file.buffer,
      });

      const pdfResult =
        await parser.getText();

      const pdfText =
        typeof pdfResult.text === "string"
          ? pdfResult.text.trim()
          : "";

      if (!pdfText) {
        return res.status(400).json({
          error:
            "PDF içinden yazı okunamadı. Dosya taranmış görüntülerden oluşuyor olabilir.",
        });
      }

      const limitedText =
        pdfText.slice(0, 30000);

      const response =
        await openai.responses.create({
          model: "gpt-4.1-mini",

          instructions:
            "Sen Türkçe konuşan bir eğitim asistanısın. " +
            "Gönderilen ders PDF'sini düzenli ve anlaşılır şekilde özetle. " +
            "Ana başlıkları, önemli kavramları ve sınavda çıkabilecek noktaları ayrı bölümlerde ver. " +
            "Markdown yıldızları kullanma.",

          input: `
Aşağıdaki PDF içeriğini Türkçe özetle:

${limitedText}
`,

          max_output_tokens: 1200,
        });

      return res.json({
        answer:
          response.output_text ||
          "PDF özeti oluşturulamadı.",

        fileName: req.file.originalname,
      });
    } catch (error) {
      console.error(
        "PDF özetleme hatası:",
        error
      );

      return res.status(500).json({
        error:
          error?.message ||
          "PDF işlenirken bir hata oluştu.",
      });
    } finally {
      if (parser) {
        try {
          await parser.destroy();
        } catch (destroyError) {
          console.log(
            "PDF parser kapatma hatası:",
            destroyError
          );
        }
      }
    }
  }
);

/* -------------------------------------------------
   PDF'DEN AI TEST OLUŞTURMA
------------------------------------------------- */

app.post(
  "/pdf-quiz",
  upload.single("pdf"),
  async (req, res) => {
    let parser = null;

    try {
      if (!req.file) {
        return res.status(400).json({
          error:
            "Lütfen bir PDF dosyası seç.",
        });
      }

      parser = new PDFParse({
        data: req.file.buffer,
      });

      const pdfResult =
        await parser.getText();

      const pdfText =
        typeof pdfResult.text === "string"
          ? pdfResult.text.trim()
          : "";

      if (!pdfText) {
        return res.status(400).json({
          error:
            "PDF içinden yazı okunamadı. Dosya taranmış görüntülerden oluşuyor olabilir.",
        });
      }

      const limitedText =
        pdfText.slice(0, 30000);

      const quizPrompt = `
Aşağıdaki PDF içeriğine göre 10 soruluk Türkçe çoktan seçmeli test hazırla.

Yalnızca aşağıdaki JSON biçiminde cevap ver:

{
  "questions": [
    {
      "question": "Soru metni",
      "options": [
        "Birinci seçenek",
        "İkinci seçenek",
        "Üçüncü seçenek",
        "Dördüncü seçenek"
      ],
      "correctAnswer": 0,
      "explanation": "Doğru cevabın kısa açıklaması"
    }
  ]
}

Kurallar:
- Tam olarak 10 soru üret.
- Sorular yalnızca PDF içeriğine dayansın.
- Her soruda tam olarak 4 seçenek olsun.
- correctAnswer değeri 0 ile 3 arasında sayı olsun.
- Sorular birbirinden farklı olsun.
- Kolay, orta ve zor sorular karışık olsun.
- Açıklamalar kısa ve anlaşılır olsun.
- JSON dışında hiçbir şey yazma.

PDF içeriği:

${limitedText}
`;

      const response =
        await openai.responses.create({
          model: "gpt-4.1-mini",

          instructions:
            "Gönderilen PDF'ye göre Türkçe çoktan seçmeli test hazırla. " +
            "Yalnızca geçerli JSON üret. " +
            "Markdown veya kod bloğu kullanma.",

          input: quizPrompt,

          max_output_tokens: 3000,
        });

      const rawText =
        response.output_text || "";

      const cleanedText = rawText
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

      let parsedQuiz;

      try {
        parsedQuiz =
          JSON.parse(cleanedText);
      } catch (parseError) {
        console.error(
          "PDF quiz JSON parse hatası:",
          cleanedText
        );

        return res.status(500).json({
          error:
            "PDF testi hazırlanırken biçim hatası oluştu. Tekrar dene.",
        });
      }

      if (
        !parsedQuiz ||
        !Array.isArray(
          parsedQuiz.questions
        )
      ) {
        return res.status(500).json({
          error:
            "PDF test verisi geçersiz geldi.",
        });
      }

      const validQuestions =
        parsedQuiz.questions
          .filter((item) => {
            return (
              item &&
              typeof item.question ===
                "string" &&
              Array.isArray(item.options) &&
              item.options.length === 4 &&
              item.options.every(
                (option) =>
                  typeof option ===
                  "string"
              ) &&
              Number.isInteger(
                item.correctAnswer
              ) &&
              item.correctAnswer >= 0 &&
              item.correctAnswer <= 3 &&
              typeof item.explanation ===
                "string"
            );
          })
          .slice(0, 10);

      if (validQuestions.length !== 10) {
        return res.status(500).json({
          error:
            "PDF testi eksik hazırlandı. Lütfen tekrar dene.",
        });
      }

      return res.json({
        questions: validQuestions,
        fileName: req.file.originalname,
      });
    } catch (error) {
      console.error(
        "PDF test oluşturma hatası:",
        error
      );

      return res.status(500).json({
        error:
          error?.message ||
          "PDF'den test oluşturulamadı.",
      });
    } finally {
      if (parser) {
        try {
          await parser.destroy();
        } catch (destroyError) {
          console.log(
            "PDF parser kapatma hatası:",
            destroyError
          );
        }
      }
    }
  }
);
/* -------------------------------------------------
   PDF'DEN FLASH KART OLUŞTURMA
------------------------------------------------- */

app.post(
  "/pdf-flashcards",
  upload.single("pdf"),
  async (req, res) => {
    let parser = null;

    try {
      if (!req.file) {
        return res.status(400).json({
          error:
            "Lütfen bir PDF dosyası seç.",
        });
      }

      parser = new PDFParse({
        data: req.file.buffer,
      });

      const pdfResult =
        await parser.getText();

      const pdfText =
        typeof pdfResult.text === "string"
          ? pdfResult.text.trim()
          : "";

      if (!pdfText) {
        return res.status(400).json({
          error:
            "PDF içinden yazı okunamadı. Dosya taranmış görüntülerden oluşuyor olabilir.",
        });
      }

      const limitedText =
        pdfText.slice(0, 30000);

      const flashcardPrompt = `
Aşağıdaki PDF içeriğine göre Türkçe flash kartlar hazırla.

Yalnızca aşağıdaki JSON biçiminde cevap ver:

{
  "cards": [
    {
      "question": "Kartın ön yüzündeki kısa soru",
      "answer": "Kartın arka yüzündeki kısa ve doğru cevap"
    }
  ]
}

Kurallar:
- Tam olarak 15 kart üret.
- Kartlar yalnızca PDF içeriğine dayansın.
- Sorular kısa, açık ve birbirinden farklı olsun.
- Cevaplar sade ve öğretici olsun.
- Her cevap en fazla 3 kısa cümle olsun.
- En önemli kavramlara öncelik ver.
- JSON dışında hiçbir şey yazma.

PDF içeriği:

${limitedText}
`;

      const response =
        await openai.responses.create({
          model: "gpt-4.1-mini",

          instructions:
            "Gönderilen PDF'ye göre Türkçe flash kart hazırla. " +
            "Yalnızca geçerli JSON üret. " +
            "Markdown, açıklama veya kod bloğu kullanma.",

          input: flashcardPrompt,

          max_output_tokens: 2400,
        });
              const rawText =
        response.output_text || "";

      const cleanedText = rawText
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

      let parsedCards;

      try {
        parsedCards =
          JSON.parse(cleanedText);
      } catch (parseError) {
        console.error(
          "PDF flash kart JSON parse hatası:",
          cleanedText
        );

        return res.status(500).json({
          error:
            "Flash kartlar hazırlanırken biçim hatası oluştu. Tekrar dene.",
        });
      }

      if (
        !parsedCards ||
        !Array.isArray(parsedCards.cards)
      ) {
        return res.status(500).json({
          error:
            "Flash kart verisi geçersiz geldi.",
        });
      }

      const validCards =
        parsedCards.cards
          .filter((item) => {
            return (
              item &&
              typeof item.question ===
                "string" &&
              item.question.trim().length >
                0 &&
              typeof item.answer ===
                "string" &&
              item.answer.trim().length > 0
            );
          })
          .map((item) => ({
            question:
              item.question.trim(),
            answer:
              item.answer.trim(),
          }))
          .slice(0, 15);

      if (validCards.length !== 15) {
        return res.status(500).json({
          error:
            "Flash kartlar eksik hazırlandı. Lütfen tekrar dene.",
        });
      }

      return res.json({
        cards: validCards,
        fileName:
          req.file.originalname,
      });
          } catch (error) {
      console.error(
        "PDF flash kart oluşturma hatası:",
        error
      );

      return res.status(500).json({
        error:
          error?.message ||
          "PDF'den flash kart oluşturulamadı.",
      });
    } finally {
      if (parser) {
        try {
          await parser.destroy();
        } catch (destroyError) {
          console.log(
            "PDF parser kapatma hatası:",
            destroyError
          );
        }
      }
    }
  }
);
/* -------------------------------------------------
   MULTER DOSYA HATASI
------------------------------------------------- */

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        error:
          "PDF dosyası en fazla 25 MB olabilir."
      });
    }

    return res.status(400).json({
      error:
        error.message ||
        "Dosya yüklenirken hata oluştu.",
    });
  }

  if (error) {
    return res.status(400).json({
      error:
        error.message ||
        "Bir hata oluştu.",
    });
  }

  next();
});

/* -------------------------------------------------
   SUNUCUYU ÇALIŞTIR
------------------------------------------------- */
app.post("/study-plan", async (req, res) => {
  try {
    const goal =
      typeof req.body.goal === "string"
        ? req.body.goal.trim()
        : "";

    if (!goal) {
      return res.status(400).json({
        error: "Çalışma hedefi boş bırakılamaz.",
      });
    }

    const response = await openai.responses.create({
      model: "gpt-4.1-mini",
     input: [
  {
    role: "system",
    content: [
      {
        type: "input_text",
        text:
          "Sen deneyimli bir çalışma koçusun. Kullanıcının hedefini analiz et. " +
          "Dersi, kalan süreyi ve günlük çalışma süresini dikkate al. " +
          "Gerçekçi ve uygulanabilir bir çalışma planı oluştur. " +
          "Plan; konu tekrarı, soru çözümü, yanlış analizi ve mini deneme içersin. " +
          "Yalnızca geçerli JSON döndür. Markdown veya açıklama kullanma.",
      },
    ],
  },
  {
    role: "user",
    content: [
      {
        type: "input_text",
        text: `
Kullanıcının hedefi:
${goal}

Bu hedefe göre tam 6 görevlik çalışma planı oluştur.

Kurallar:
- Görevler mantıklı sırada ilerlesin.
- İlk görev konu öğrenme veya konu tekrarı olsun.
- En az 2 görev soru çözümü içersin.
- En az 1 görev yanlış analizi veya tekrar içersin.
- En az 1 görev mini deneme içersin.
- Aynı görevleri tekrar etme.
- Kullanıcının belirttiği gün ve çalışma süresini dikkate al.
- Saat belirtilmediyse "30 dk", "45 dk" veya "60 dk" yaz.
- Ders adı hedeften anlaşılabiliyorsa doğru dersi yaz.
Her görev için "priority" alanını ekle.

Sadece şu değerlerden birini kullan:
"Düşük"
"Orta"
"Yüksek"
Sadece bu JSON biçiminde cevap ver:
{
  "plans": [
    {
      "subject": "Matematik",
      "task": "Türev konu tekrarı yap ve temel formülleri çıkar",
      "time": "45 dk",
      "priority": "Yüksek"
    }
  ]
}
`,
      },
    ],
  },
],

max_output_tokens: 1200, 
  
    });

    const rawText = response.output_text?.trim();

    if (!rawText) {
      throw new Error("AI boş cevap verdi.");
    }

    const cleanText = rawText
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const parsed = JSON.parse(cleanText);

    if (!Array.isArray(parsed.plans)) {
      throw new Error("Geçersiz çalışma planı formatı.");
    }

    const plans = parsed.plans
      .slice(0, 7)
      .map((item) => ({
        subject:
          typeof item.subject === "string"
            ? item.subject.trim()
            : "Genel",
        task:
          typeof item.task === "string"
            ? item.task.trim()
            : "Çalışma görevi",
        time:
          typeof item.time === "string"
            ? item.time.trim()
            : "19:00",
            priority:
  ["Düşük", "Orta", "Yüksek"].includes(item.priority)
    ? item.priority
    : "Orta",
      }))
      .filter((item) => item.task);

    return res.json({
      plans,
    });
  } catch (error) {
    console.log("AI çalışma planı hatası:", error);

    return res.status(500).json({
      error:
        error.message ||
        "AI çalışma planı oluşturulamadı.",
    });
  }
});
app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `AI Study sunucusu ${PORT} portunda çalışıyor.`
  );
});