import express from "express";
import multer from "multer";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/* =========================
   Multer (Memory Only)
========================= */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      cb(new Error("Only image files allowed"), false);
    }
    cb(null, true);
  },
});

/* =========================
   AI ANALYSIS ROUTE
========================= */
app.post("/analyze-image", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Image is required" });
    }

    const base64Image = req.file.buffer.toString("base64");

    /* ---------- STRICT PROMPT ---------- */
const prompt = `
You are an AI skin analysis assistant.

Analyze the provided face image and IDENTIFY THE MOST PROMINENT SKIN CONCERN
based on visible visual cues, even if subtle.

IMPORTANT RULES:
- Do NOT default to "none" unless the skin appears exceptionally clear
- Always choose the BEST-MATCH concern based on relative appearance
- Make a comparative judgement, not a medical diagnosis
- Minor acne, spots, dullness, or texture count as valid concerns
- Confidence should reflect visual strength, not certainty

Return ONLY valid JSON. No explanations.

JSON schema (follow exactly):

{
  "skin_type": "oily | dry | combination | normal | sensitive",
  "skin_issue":
    "acne_pimple |
     dark_spots_marks |
     acne_scars |
     pigmentation |
     dullness |
     wrinkles_anti_aging |
     skin_sensitivity |
     under_eye_dark_circles |
     none",
  "confidence": 0.0,
  "detected_features": [
    "short visible observation",
    "short visible observation"
  ]
}
`;


    /* ---------- OpenAI Call ---------- */
    const response = await openai.responses.create({
        model: "gpt-4.1-mini",
        input: [
            {
            role: "user",
            content: [
                { type: "input_text", text: prompt },
                {
                type: "input_image",
                image_url: `data:${req.file.mimetype};base64,${base64Image}`,
                },
            ],
            },
        ],
        max_output_tokens: 200,
        });

        console.log(
  `Tokens used → Input: ${response.usage.input_tokens}, Output: ${response.usage.output_tokens}`
);


    /* ---------- Parse & Validate ---------- */
    const outputText = response.output_text;
    let result;
try {
  result = JSON.parse(outputText);
} catch {
  return res.status(500).json({ error: "Invalid AI JSON response" });
}


    const validSkinTypes = ["oily", "dry", "combination", "normal", "sensitive"];
    const validIssues = [
        "acne_pimple",
        "dark_spots_marks",
        "acne_scars",
        "pigmentation",
        "dullness",
        "wrinkles_anti_aging",
        "skin_sensitivity",
        "under_eye_dark_circles",
        "none"
    ];

    if (!validSkinTypes.includes(result.skin_type)) {
      result.skin_type = "normal";
    }

    if (!validIssues.includes(result.skin_issue)) {
      result.skin_issue = "none";
    }

    result.confidence = Math.min(1, Math.max(0, Number(result.confidence) || 0.5));

    if (!Array.isArray(result.detected_features)) {
      result.detected_features = [];
    }

    /* ---------- Response ---------- */
    res.json({
      skinType: result.skin_type,
      skinIssue: result.skin_issue,
      confidence: result.confidence,
      detectedFeatures: result.detected_features,
    });

  } catch (error) {
    console.error("AI Analysis Error:", error);
    res.status(500).json({ error: "AI analysis failed" });
  }
});

app.get("/", (req, res) => {
    res.send("Face App Backend is running.");
});

/* =========================
   SERVER
========================= */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 AI server running on port ${PORT}`);
});



// import express from "express";
// import multer from "multer";
// import cors from "cors";
// import dotenv from "dotenv";
// import OpenAI from "openai";

// dotenv.config();

// const app = express();
// app.use(cors());
// app.use(express.json());

// const openai = new OpenAI({
//   apiKey: process.env.OPENAI_API_KEY,
// });

// /* =========================
//    Multer (Memory Only)
// ========================= */
// const upload = multer({
//   storage: multer.memoryStorage(),
//   limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
//   fileFilter: (req, file, cb) => {
//     if (!file.mimetype.startsWith("image/")) {
//       cb(new Error("Only image files allowed"), false);
//     }
//     cb(null, true);
//   },
// });

// /* =========================
//    AI ANALYSIS ROUTE
// ========================= */
// app.post("/analyze-image", upload.single("image"), async (req, res) => {
//   try {
//     if (!req.file) {
//       return res.status(400).json({ error: "Image is required" });
//     }

//     const base64Image = req.file.buffer.toString("base64");

//     /* ---------- STRICT PROMPT ---------- */
// const prompt = `
// You are an AI skin analysis assistant.

// Analyze the provided face image and IDENTIFY THE MOST PROMINENT SKIN CONCERN
// based on visible visual cues, even if subtle.

// IMPORTANT RULES:
// - Do NOT default to "none" unless the skin appears exceptionally clear
// - Always choose the BEST-MATCH concern based on relative appearance
// - Make a comparative judgement, not a medical diagnosis
// - Minor acne, spots, dullness, or texture count as valid concerns
// - Confidence should reflect visual strength, not certainty

// Return ONLY valid JSON. No explanations.

// JSON schema (follow exactly):

// {
//   "skin_type": "oily | dry | combination | normal | sensitive",
//   "skin_issue":
//     "acne_pimple |
//      dark_spots_marks |
//      acne_scars |
//      pigmentation |
//      dullness |
//      wrinkles_anti_aging |
//      skin_sensitivity |
//      under_eye_dark_circles |
//      none",
//   "confidence": 0.0,
//   "detected_features": [
//     "short visible observation",
//     "short visible observation"
//   ]
// }
// `;


//     /* ---------- OpenAI Call ---------- */
//     const response = await openai.chat.completions.create({
//       model: "gpt-4.1-mini",
//       temperature: 0,
//       max_tokens: 200,
//       messages: [
//         {
//           role: "user",
//           content: [
//             { type: "text", text: prompt },
//             {
//               type: "image_url",
//               image_url: {
//                 url: `data:${req.file.mimetype};base64,${base64Image}`,
//               },
//             },
//           ],
//         },
//       ],
//     });

//     /* ---------- Parse & Validate ---------- */
//     let result;
//     try {
//       result = JSON.parse(response.choices[0].message.content);
//     } catch {
//       return res.status(500).json({ error: "Invalid AI JSON response" });
//     }

//     const validSkinTypes = ["oily", "dry", "combination", "normal", "sensitive"];
//     const validIssues = [
//         "acne_pimple",
//         "dark_spots_marks",
//         "acne_scars",
//         "pigmentation",
//         "dullness",
//         "wrinkles_anti_aging",
//         "skin_sensitivity",
//         "under_eye_dark_circles",
//         "none"
//     ];

//     if (!validSkinTypes.includes(result.skin_type)) {
//       result.skin_type = "normal";
//     }

//     if (!validIssues.includes(result.skin_issue)) {
//       result.skin_issue = "none";
//     }

//     result.confidence = Math.min(1, Math.max(0, Number(result.confidence) || 0.5));

//     if (!Array.isArray(result.detected_features)) {
//       result.detected_features = [];
//     }

//     /* ---------- Response ---------- */
//     res.json({
//       skinType: result.skin_type,
//       skinIssue: result.skin_issue,
//       confidence: result.confidence,
//       detectedFeatures: result.detected_features,
//     });

//   } catch (error) {
//     console.error("AI Analysis Error:", error);
//     res.status(500).json({ error: "AI analysis failed" });
//   }
// });

// app.get("/", (req, res) => {
//     res.send("Face App Backend is running.");
// });

// /* =========================
//    SERVER
// ========================= */
// const PORT = process.env.PORT || 5000;
// app.listen(PORT, () => {
//   console.log(`🚀 AI server running on port ${PORT}`);
// });
