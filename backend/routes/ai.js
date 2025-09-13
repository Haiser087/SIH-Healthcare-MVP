import express from 'express';
import { body, validationResult } from 'express-validator';
import { authenticateToken as auth } from '../middleware/auth.js';

const router = express.Router();

// Enhanced symptom analysis with regional terminology and fuzzy matching
const symptomAnalysisDB = {
  // Cardiology symptoms
  'chest pain': { specialty: 'Cardiology', urgency: 'high', confidence: 0.9 },
  'heart palpitations': { specialty: 'Cardiology', urgency: 'high', confidence: 0.85 },
  'shortness of breath': { specialty: 'Cardiology', urgency: 'high', confidence: 0.8 },
  'chest tightness': { specialty: 'Cardiology', urgency: 'high', confidence: 0.8 },
  'irregular heartbeat': { specialty: 'Cardiology', urgency: 'high', confidence: 0.9 },
  'high blood pressure': { specialty: 'Cardiology', urgency: 'medium', confidence: 0.7 },
  'chest discomfort': { specialty: 'Cardiology', urgency: 'medium', confidence: 0.75 },

  // Neurology symptoms
  'headache': { specialty: 'Neurology', urgency: 'medium', confidence: 0.6 },
  'severe headache': { specialty: 'Neurology', urgency: 'high', confidence: 0.9 },
  'migraine': { specialty: 'Neurology', urgency: 'medium', confidence: 0.85 },
  'dizziness': { specialty: 'Neurology', urgency: 'medium', confidence: 0.7 },
  'memory problems': { specialty: 'Neurology', urgency: 'medium', confidence: 0.8 },
  'seizure': { specialty: 'Neurology', urgency: 'high', confidence: 0.95 },
  'numbness': { specialty: 'Neurology', urgency: 'medium', confidence: 0.7 },
  'tingling': { specialty: 'Neurology', urgency: 'low', confidence: 0.6 },
  'confusion': { specialty: 'Neurology', urgency: 'high', confidence: 0.8 },
  'loss of consciousness': { specialty: 'Neurology', urgency: 'high', confidence: 0.95 },

  // Gastroenterology symptoms
  'stomach pain': { specialty: 'Gastroenterology', urgency: 'medium', confidence: 0.7 },
  'abdominal pain': { specialty: 'Gastroenterology', urgency: 'medium', confidence: 0.75 },
  'nausea': { specialty: 'Gastroenterology', urgency: 'low', confidence: 0.5 },
  'vomiting': { specialty: 'Gastroenterology', urgency: 'medium', confidence: 0.6 },
  'diarrhea': { specialty: 'Gastroenterology', urgency: 'low', confidence: 0.6 },
  'constipation': { specialty: 'Gastroenterology', urgency: 'low', confidence: 0.5 },
  'heartburn': { specialty: 'Gastroenterology', urgency: 'low', confidence: 0.6 },
  'bloating': { specialty: 'Gastroenterology', urgency: 'low', confidence: 0.5 },
  'acid reflux': { specialty: 'Gastroenterology', urgency: 'low', confidence: 0.7 },

  // Orthopedics symptoms
  'joint pain': { specialty: 'Orthopedics', urgency: 'medium', confidence: 0.8 },
  'back pain': { specialty: 'Orthopedics', urgency: 'medium', confidence: 0.75 },
  'muscle pain': { specialty: 'Orthopedics', urgency: 'low', confidence: 0.6 },
  'bone pain': { specialty: 'Orthopedics', urgency: 'medium', confidence: 0.8 },
  'fracture': { specialty: 'Orthopedics', urgency: 'high', confidence: 0.95 },
  'sprain': { specialty: 'Orthopedics', urgency: 'medium', confidence: 0.8 },
  'stiffness': { specialty: 'Orthopedics', urgency: 'low', confidence: 0.6 },
  'swelling': { specialty: 'Orthopedics', urgency: 'medium', confidence: 0.6 },

  // Dermatology symptoms
  'skin rash': { specialty: 'Dermatology', urgency: 'low', confidence: 0.8 },
  'acne': { specialty: 'Dermatology', urgency: 'low', confidence: 0.9 },
  'skin lesion': { specialty: 'Dermatology', urgency: 'medium', confidence: 0.8 },
  'itching': { specialty: 'Dermatology', urgency: 'low', confidence: 0.6 },
  'hair loss': { specialty: 'Dermatology', urgency: 'low', confidence: 0.7 },
  'eczema': { specialty: 'Dermatology', urgency: 'medium', confidence: 0.8 },
  'psoriasis': { specialty: 'Dermatology', urgency: 'medium', confidence: 0.85 },

  // ENT symptoms
  'sore throat': { specialty: 'ENT', urgency: 'low', confidence: 0.7 },
  'ear pain': { specialty: 'ENT', urgency: 'medium', confidence: 0.8 },
  'hearing loss': { specialty: 'ENT', urgency: 'medium', confidence: 0.9 },
  'nasal congestion': { specialty: 'ENT', urgency: 'low', confidence: 0.6 },
  'voice changes': { specialty: 'ENT', urgency: 'medium', confidence: 0.7 },
  'tinnitus': { specialty: 'ENT', urgency: 'medium', confidence: 0.8 },
  'throat infection': { specialty: 'ENT', urgency: 'medium', confidence: 0.8 },

  // Pulmonology symptoms
  'cough': { specialty: 'Pulmonology', urgency: 'low', confidence: 0.5 },
  'persistent cough': { specialty: 'Pulmonology', urgency: 'medium', confidence: 0.8 },
  'wheezing': { specialty: 'Pulmonology', urgency: 'medium', confidence: 0.8 },
  'difficulty breathing': { specialty: 'Pulmonology', urgency: 'high', confidence: 0.9 },
  'asthma': { specialty: 'Pulmonology', urgency: 'medium', confidence: 0.9 },
  'bronchitis': { specialty: 'Pulmonology', urgency: 'medium', confidence: 0.85 },

  // General Medicine symptoms (catch-all)
  'fever': { specialty: 'General Medicine', urgency: 'medium', confidence: 0.6 },
  'fatigue': { specialty: 'General Medicine', urgency: 'low', confidence: 0.4 },
  'weight loss': { specialty: 'General Medicine', urgency: 'medium', confidence: 0.6 },
  'weight gain': { specialty: 'General Medicine', urgency: 'low', confidence: 0.5 },
  'cold symptoms': { specialty: 'General Medicine', urgency: 'low', confidence: 0.6 },
  'flu symptoms': { specialty: 'General Medicine', urgency: 'medium', confidence: 0.7 }
};

// Regional medical terminology mapping (supports multiple Indian languages)
const regionalTerminology = {
  // Hindi terms
  'bukhar': 'fever',
  'sir dard': 'headache',
  'pet dard': 'stomach pain',
  'khasi': 'cough',
  'saans lene mein takleef': 'difficulty breathing',
  'chakkar ana': 'dizziness',
  'vomiting': 'vomiting',
  'diarrhea': 'diarrhea',
  'pet mein gas': 'bloating',
  
  // Bengali terms
  'jor': 'fever',
  'matha byatha': 'headache',
  'pet byatha': 'stomach pain',
  'kashi': 'cough',
  'shash nite koshto': 'difficulty breathing',
  'ghora ghori': 'dizziness',
  
  // Telugu terms
  'veppu': 'fever',
  'tala noppi': 'headache',
  'kodupu noppi': 'stomach pain',
  'duma': 'cough',
  'usula pattadam': 'difficulty breathing',
  
  // Tamil terms
  'kaichal': 'fever',
  'thala vali': 'headache',
  'vayiru vali': 'stomach pain',
  'irannal': 'cough',
  'moochu vidal': 'difficulty breathing',
  
  // Marathi terms
  'taap': 'fever',
  'dokhe dukhhne': 'headache',
  'potache dukhne': 'stomach pain',
  'khokla': 'cough',
  'shwas ghenya madhe truit': 'difficulty breathing',
  
  // Gujarati terms
  'jwar': 'fever',
  'matha ni vedna': 'headache',
  'pet ni vedna': 'stomach pain',
  'khanskhi': 'cough',
  'saans leva mein takleef': 'difficulty breathing',
  
  // Kannada terms
  'jwara': 'fever',
  'tale novu': 'headache',
  'hotte novu': 'stomach pain',
  'kemmu': 'cough',
  'uysir adadalli kashta': 'difficulty breathing',
  
  // Punjabi terms
  'bukhar': 'fever',
  'sir vich dard': 'headache',
  'dhidd vich dard': 'stomach pain',
  'khangh': 'cough',
  'saans lain vich mushkil': 'difficulty breathing',
  
  // Malayalam terms
  'pathukam': 'fever',
  'tala vedana': 'headache',
  'vayar vedana': 'stomach pain',
  'chuma': 'cough',
  'swiss edukkan pattatha': 'difficulty breathing',
  
  // Common alternative spellings and variations
  'head ache': 'headache',
  'stomach ache': 'stomach pain',
  'breath problem': 'difficulty breathing',
  'breathing problem': 'difficulty breathing',
  'heart beat fast': 'heart palpitations',
  'fast heart beat': 'heart palpitations'
};

// Symptom severity indicators
const severityKeywords = {
  high: ['severe', 'intense', 'unbearable', 'extreme', 'acute', 'sharp', 'excruciating', 'tivra', 'gambhir', 'kathor'],
  medium: ['moderate', 'noticeable', 'considerable', 'madhyam', 'samanya'],
  low: ['mild', 'slight', 'minor', 'halka', 'kam']
};

// Duration indicators
const durationKeywords = {
  acute: ['sudden', 'minutes', 'hours', 'achanak', 'turant'],
  subacute: ['days', 'week', 'din', 'hafta'],
  chronic: ['months', 'years', 'long time', 'mahine', 'saal', 'lamba samay']
};

// Specialist information database
const specialistInfo = {
  'Cardiology': {
    name: 'Cardiologist',
    description: 'Heart and cardiovascular system specialist',
    commonConditions: ['Heart disease', 'High blood pressure', 'Arrhythmia', 'Heart failure'],
    urgencyMap: { high: 'Immediate', medium: 'Within 24 hours', low: 'Within a week' }
  },
  'Neurology': {
    name: 'Neurologist',
    description: 'Brain and nervous system specialist',
    commonConditions: ['Migraine', 'Epilepsy', 'Stroke', 'Multiple sclerosis'],
    urgencyMap: { high: 'Emergency', medium: 'Within 48 hours', low: 'Within a week' }
  },
  'Gastroenterology': {
    name: 'Gastroenterologist',
    description: 'Digestive system specialist',
    commonConditions: ['IBS', 'GERD', 'Ulcers', 'Inflammatory bowel disease'],
    urgencyMap: { high: 'Same day', medium: 'Within 3 days', low: 'Within 2 weeks' }
  },
  'Orthopedics': {
    name: 'Orthopedic Surgeon',
    description: 'Bone, joint, and muscle specialist',
    commonConditions: ['Arthritis', 'Fractures', 'Sports injuries', 'Back problems'],
    urgencyMap: { high: 'Same day', medium: 'Within a week', low: 'Within 2 weeks' }
  },
  'Dermatology': {
    name: 'Dermatologist',
    description: 'Skin, hair, and nail specialist',
    commonConditions: ['Acne', 'Eczema', 'Psoriasis', 'Skin cancer screening'],
    urgencyMap: { high: 'Within a week', medium: 'Within 2 weeks', low: 'Within a month' }
  },
  'ENT': {
    name: 'ENT Specialist',
    description: 'Ear, nose, and throat specialist',
    commonConditions: ['Hearing loss', 'Sinus problems', 'Throat infections', 'Voice disorders'],
    urgencyMap: { high: 'Same day', medium: 'Within 3 days', low: 'Within a week' }
  },
  'Pulmonology': {
    name: 'Pulmonologist',
    description: 'Lung and respiratory system specialist',
    commonConditions: ['Asthma', 'COPD', 'Pneumonia', 'Sleep apnea'],
    urgencyMap: { high: 'Emergency', medium: 'Same day', low: 'Within a week' }
  },
  'General Medicine': {
    name: 'General Physician',
    description: 'Primary care doctor for general health issues',
    commonConditions: ['Common cold', 'Flu', 'General checkups', 'Preventive care'],
    urgencyMap: { high: 'Same day', medium: 'Within 3 days', low: 'Within a week' }
  }
};

// Advanced fuzzy string matching for symptom recognition
function calculateLevenshteinDistance(a, b) {
  const matrix = [];
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

function fuzzyMatch(input, target, threshold = 0.7) {
  const distance = calculateLevenshteinDistance(input.toLowerCase(), target.toLowerCase());
  const maxLength = Math.max(input.length, target.length);
  const similarity = (maxLength - distance) / maxLength;
  return similarity >= threshold ? similarity : 0;
}

// Enhanced symptom analysis with contextual scoring
function analyzeSymptomText(text, userInfo = {}) {
  const normalizedText = text.toLowerCase().trim();
  const detectedSymptoms = [];
  const recommendations = new Map();
  
  // Step 1: Regional terminology translation
  let translatedText = normalizedText;
  Object.entries(regionalTerminology).forEach(([regional, english]) => {
    if (normalizedText.includes(regional.toLowerCase())) {
      translatedText = translatedText.replace(regional.toLowerCase(), english);
    }
  });
  
  // Step 2: Direct matching with fuzzy search
  Object.entries(symptomAnalysisDB).forEach(([symptom, data]) => {
    let confidence = 0;
    
    // Exact match
    if (translatedText.includes(symptom)) {
      confidence = data.confidence;
    } else {
      // Fuzzy matching
      const words = translatedText.split(' ');
      const symptomWords = symptom.split(' ');
      
      for (const word of words) {
        for (const symptomWord of symptomWords) {
          const fuzzyScore = fuzzyMatch(word, symptomWord, 0.8);
          if (fuzzyScore > 0) {
            confidence = Math.max(confidence, data.confidence * fuzzyScore * 0.8);
          }
        }
      }
    }
    
    if (confidence > 0.3) {
      // Step 3: Contextual scoring based on severity and duration
      let contextualScore = confidence;
      
      // Severity adjustment
      Object.entries(severityKeywords).forEach(([level, keywords]) => {
        keywords.forEach(keyword => {
          if (normalizedText.includes(keyword.toLowerCase())) {
            switch (level) {
              case 'high':
                contextualScore *= 1.3;
                data.urgency = 'high';
                break;
              case 'medium':
                contextualScore *= 1.1;
                break;
              case 'low':
                contextualScore *= 0.9;
                break;
            }
          }
        });
      });
      
      // Duration adjustment
      Object.entries(durationKeywords).forEach(([duration, keywords]) => {
        keywords.forEach(keyword => {
          if (normalizedText.includes(keyword.toLowerCase())) {
            switch (duration) {
              case 'chronic':
                contextualScore *= 1.2;
                break;
              case 'acute':
                if (data.urgency !== 'high') {
                  data.urgency = 'medium';
                }
                contextualScore *= 1.15;
                break;
            }
          }
        });
      });
      
      // Age-based adjustments
      if (userInfo.age) {
        if (userInfo.age > 65) {
          contextualScore *= 1.1; // Higher concern for elderly
          if (data.urgency === 'low') data.urgency = 'medium';
        } else if (userInfo.age < 18) {
          contextualScore *= 1.05; // Slight increase for children
        }
      }
      
      detectedSymptoms.push({
        symptom,
        specialty: data.specialty,
        urgency: data.urgency,
        confidence: Math.min(contextualScore, 0.95)
      });
      
      // Update specialist recommendations
      if (recommendations.has(data.specialty)) {
        const existing = recommendations.get(data.specialty);
        recommendations.set(data.specialty, {
          specialty: data.specialty,
          urgency: data.urgency === 'high' || existing.urgency === 'high' ? 'high' : 
                  (data.urgency === 'medium' || existing.urgency === 'medium' ? 'medium' : 'low'),
          confidence: Math.max(existing.confidence, contextualScore),
          symptoms: [...existing.symptoms, symptom]
        });
      } else {
        recommendations.set(data.specialty, {
          specialty: data.specialty,
          urgency: data.urgency,
          confidence: contextualScore,
          symptoms: [symptom],
          info: specialistInfo[data.specialty]
        });
      }
    }
  });
  
  // Step 4: Sort recommendations by confidence and urgency
  const sortedRecommendations = Array.from(recommendations.values()).sort((a, b) => {
    // Prioritize high urgency
    if (a.urgency === 'high' && b.urgency !== 'high') return -1;
    if (b.urgency === 'high' && a.urgency !== 'high') return 1;
    
    // Then by confidence
    return b.confidence - a.confidence;
  });
  
  return {
    detectedSymptoms: detectedSymptoms.sort((a, b) => b.confidence - a.confidence),
    recommendations: sortedRecommendations,
    analysisMetrics: {
      totalSymptoms: detectedSymptoms.length,
      highConfidenceSymptoms: detectedSymptoms.filter(s => s.confidence > 0.7).length,
      urgentSymptoms: detectedSymptoms.filter(s => s.urgency === 'high').length,
      textComplexity: normalizedText.split(' ').length
    }
  };
}

// AI Symptom Analysis Endpoint
router.post('/analyze-symptoms', [
  // Temporarily remove auth for testing - add back in production
  // auth,
  body('symptoms').isString().isLength({ min: 3, max: 1000 }),
  body('age').optional().isInt({ min: 0, max: 150 }),
  body('gender').optional().isIn(['male', 'female', 'other']),
  body('duration').optional().isString(),
  body('severity').optional().isInt({ min: 1, max: 10 }),
  body('language').optional().isIn(['en', 'hi', 'bn', 'te', 'mr', 'ta', 'gu', 'kn', 'or', 'pa', 'ml', 'as'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { symptoms, age, gender, duration, severity, language = 'en' } = req.body;

    // Enhanced symptom analysis
    const userInfo = { age, gender, duration, severity };
    const analysisResult = analyzeSymptomText(symptoms, userInfo);
    
    let { detectedSymptoms, recommendations, analysisMetrics } = analysisResult;
    
    // If no specific symptoms found, recommend General Medicine
    if (recommendations.length === 0) {
      recommendations = [{
        specialty: 'General Medicine',
        urgency: 'medium',
        confidence: 0.5,
        info: specialistInfo['General Medicine'],
        symptoms: ['general health concern']
      }];
    }
    
    // Calculate overall confidence
    const maxConfidence = recommendations.length > 0 ? recommendations[0].confidence : 0.5;

    // Generate personalized advice based on age, gender, etc.
    const personalizedAdvice = generatePersonalizedAdvice({
      age,
      gender,
      duration,
      severity,
      recommendations,
      language
    });

    res.json({
      success: true,
      data: {
        detectedSymptoms: detectedSymptoms.slice(0, 10), // Top 10 symptoms
        recommendations: recommendations.slice(0, 3), // Top 3 recommendations
        confidence: maxConfidence,
        personalizedAdvice,
        disclaimer: getDisclaimer(language),
        urgency: recommendations[0]?.urgency || 'medium',
        analysisMetrics: {
          ...analysisMetrics,
          processingTime: Date.now() - new Date(req.timestamp || Date.now()),
          recommendationCount: recommendations.length,
          averageConfidence: recommendations.reduce((sum, r) => sum + r.confidence, 0) / recommendations.length || 0
        },
        enhancedFeatures: {
          regionalTerminologySupport: true,
          fuzzyMatching: true,
          contextualScoring: true,
          multilingualAnalysis: true
        },
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('AI Analysis Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to analyze symptoms',
      error: error.message
    });
  }
});

// Get Available Specialties
router.get('/specialties', /* auth, */ async (req, res) => {
  try {
    const specialties = Object.entries(specialistInfo).map(([key, value]) => ({
      id: key,
      name: value.name,
      description: value.description,
      commonConditions: value.commonConditions
    }));

    res.json({
      success: true,
      data: { specialties }
    });

  } catch (error) {
    console.error('Specialties Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch specialties'
    });
  }
});

// Chat History Endpoint
router.post('/chat-history', [
  auth,
  body('chatData').isObject(),
  body('recommendations').isArray()
], async (req, res) => {
  try {
    const { chatData, recommendations } = req.body;
    
    // In a real application, you would save this to a database
    // For now, we'll just return a success response
    
    res.json({
      success: true,
      message: 'Chat history saved successfully',
      chatId: Date.now().toString()
    });

  } catch (error) {
    console.error('Chat History Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to save chat history'
    });
  }
});

// Helper Functions
function generatePersonalizedAdvice({ age, gender, duration, severity, recommendations, language }) {
  const advice = {
    en: {
      general: "Based on your symptoms, I recommend consulting with the following specialists.",
      urgent: "Your symptoms suggest you should seek medical attention soon.",
      chronic: "If symptoms persist, please consult a healthcare professional.",
      pediatric: "For children, it's always best to consult with a pediatrician first.",
      elderly: "Given your age, it's important to monitor these symptoms closely."
    },
    hi: {
      general: "आपके लक्षणों के आधार पर, मैं निम्नलिखित विशेषज्ञों से सलाह लेने की सिफारिश करता हूं।",
      urgent: "आपके लक्षण बताते हैं कि आपको जल्द चिकित्सा सहायता लेनी चाहिए।",
      chronic: "यदि लक्षण बने रहते हैं, तो कृपया किसी स्वास्थ्य पेशेवर से सलाह लें।",
      pediatric: "बच्चों के लिए, हमेशा पहले बाल रोग विशेषज्ञ से सलाह लेना सबसे अच्छा है।",
      elderly: "आपकी उम्र को देखते हुए, इन लक्षणों पर बारीकी से नजर रखना जरूरी है।"
    },
    es: {
      general: "Basado en tus síntomas, recomiendo consultar con los siguientes especialistas.",
      urgent: "Tus síntomas sugieren que debes buscar atención médica pronto.",
      chronic: "Si los síntomas persisten, consulta a un profesional de la salud.",
      pediatric: "Para niños, siempre es mejor consultar primero con un pediatra.",
      elderly: "Dada tu edad, es importante monitorear estos síntomas de cerca."
    }
  };

  let message = advice[language]?.general || advice.en.general;

  if (age && age < 18) {
    message += " " + (advice[language]?.pediatric || advice.en.pediatric);
  } else if (age && age > 65) {
    message += " " + (advice[language]?.elderly || advice.en.elderly);
  }

  if (recommendations[0]?.urgency === 'high') {
    message += " " + (advice[language]?.urgent || advice.en.urgent);
  }

  if (duration && (duration.includes('weeks') || duration.includes('months'))) {
    message += " " + (advice[language]?.chronic || advice.en.chronic);
  }

  return message;
}

function getDisclaimer(language = 'en') {
  const disclaimers = {
    en: "This AI analysis is for informational purposes only and should not replace professional medical advice. Please consult with a healthcare provider for proper diagnosis and treatment.",
    hi: "यह AI विश्लेषण केवल जानकारी के उद्देश्यों के लिए है और पेशेवर चिकित्सा सलाह का स्थान नहीं ले सकता। उचित निदान और उपचार के लिए कृपया किसी स्वास्थ्य प्रदाता से सलाह लें।",
    es: "Este análisis de IA es solo para fines informativos y no debe reemplazar el consejo médico profesional. Consulta con un proveedor de atención médica para un diagnóstico y tratamiento adecuados."
  };

  return disclaimers[language] || disclaimers.en;
}

export default router;
