import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

// API base URL
const API_BASE_URL = 'http://localhost:5000/api';

// Language Selector Component
const LanguageSelector = ({ language, setLanguage, translations }) => {
  const [isOpen, setIsOpen] = useState(false);
  const currentLang = translations[language];

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 bg-white bg-opacity-20 text-white border border-white border-opacity-30 rounded-xl px-4 py-2 text-sm hover:bg-opacity-30 transition-all"
      >
        <span className="text-lg">{currentLang.flag}</span>
        <span className="font-medium">{currentLang.name}</span>
        <svg className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      
      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute top-12 right-0 w-64 bg-white rounded-xl shadow-2xl border border-gray-200 py-2 z-20 max-h-80 overflow-y-auto">
            <div className="px-4 py-2 border-b border-gray-100">
              <p className="text-sm font-semibold text-gray-700">Select Language / भाषा चुनें</p>
            </div>
            {Object.entries(translations).map(([code, lang]) => (
              <button
                key={code}
                onClick={() => {
                  setLanguage(code);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center space-x-3 px-4 py-3 hover:bg-blue-50 transition-colors ${
                  code === language ? 'bg-blue-100 border-r-4 border-blue-500' : ''
                }`}
              >
                <span className="text-2xl">{lang.flag}</span>
                <div className="flex-1 text-left">
                  <div className="font-semibold text-gray-800">{lang.name}</div>
                  <div className="text-xs text-gray-500 truncate">AI स्वास्थ्य सहायक</div>
                </div>
                {code === language && (
                  <svg className="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

// Voice Input Component
const VoiceInput = ({ onVoiceInput, language, translations, isListening, setIsListening }) => {
  const [isSupported, setIsSupported] = useState(false);

  useEffect(() => {
    setIsSupported('webkitSpeechRecognition' in window || 'SpeechRecognition' in window);
  }, []);

  const startVoiceInput = () => {
    if (!isSupported) {
      alert('Voice input is not supported in your browser.');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    // Language mapping for speech recognition
    const speechLangMap = {
      'en': 'en-US',
      'hi': 'hi-IN',
      'bn': 'bn-IN',
      'te': 'te-IN',
      'mr': 'mr-IN',
      'ta': 'ta-IN',
      'gu': 'gu-IN',
      'kn': 'kn-IN',
      'or': 'or-IN',
      'pa': 'pa-IN',
      'ml': 'ml-IN',
      'as': 'as-IN'
    };

    recognition.lang = speechLangMap[language] || 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      onVoiceInput(transcript);
      setIsListening(false);
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  if (!isSupported) return null;

  return (
    <button
      onClick={startVoiceInput}
      disabled={isListening}
      className={`p-2 rounded-full transition-all ${
        isListening 
          ? 'bg-red-500 text-white animate-pulse' 
          : 'bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-600'
      }`}
      title={translations[language].voiceInput}
    >
      {isListening ? (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" clipRule="evenodd" />
          <path fillRule="evenodd" d="M4 5a2 2 0 012-2h8a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 1a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
        </svg>
      ) : (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
        </svg>
      )}
    </button>
  );
};

const AISymptomChecker = ({ isVisible, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [language, setLanguage] = useState('en');
  const [currentStep, setCurrentStep] = useState('greeting');
  const [symptoms, setSymptoms] = useState([]);
  const [userInfo, setUserInfo] = useState({});
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  // Comprehensive multilingual translations for Indian languages
  const translations = {
    en: {
      name: "English",
      flag: "🇺🇸",
      greeting: "Hello! I'm your AI health assistant. I can help you find the right specialist based on your symptoms. What symptoms are you experiencing?",
      askAge: "Could you tell me your age? This helps me provide better recommendations.",
      askGender: "What's your gender? (Male/Female/Other)",
      askDuration: "How long have you been experiencing these symptoms?",
      askSeverity: "On a scale of 1-10, how would you rate the severity of your symptoms?",
      analyzing: "Let me analyze your symptoms...",
      recommendation: "Based on your symptoms, I recommend consulting with:",
      bookAppointment: "Book Appointment",
      startOver: "Start Over",
      placeholder: "Type your symptoms here...",
      send: "Send",
      language: "Language",
      close: "Close",
      typing: "AI is typing...",
      voiceInput: "Voice Input",
      listening: "Listening...",
      confidence: "Confidence"
    },
    hi: {
      name: "हिंदी",
      flag: "🇮🇳",
      greeting: "नमस्ते! मैं आपका AI स्वास्थ्य सहायक हूं। मैं आपके लक्षणों के आधार पर सही विशेषज्ञ खोजने में आपकी मदद कर सकता हूं। आप कौन से लक्षण महसूस कर रहे हैं?",
      askAge: "क्या आप मुझे अपनी उम्र बता सकते हैं? इससे मुझे बेहतर सुझाव देने में मदद मिलती है।",
      askGender: "आपका लिंग क्या है? (पुरुष/महिला/अन्य)",
      askDuration: "आप कितने समय से इन लक्षणों का अनुभव कर रहे हैं?",
      askSeverity: "1-10 के पैमाने पर, आप अपने लक्षणों की गंभीरता को कैसे रेट करेंगे?",
      analyzing: "आपके लक्षणों का विश्लेषण कर रहा हूं...",
      recommendation: "आपके लक्षणों के आधार पर, मैं सुझाता हूं कि आप इनसे सलाह लें:",
      bookAppointment: "अपॉइंटमेंट बुक करें",
      startOver: "फिर से शुरू करें",
      placeholder: "यहाँ अपने लक्षण लिखें...",
      send: "भेजें",
      language: "भाषा",
      close: "बंद करें",
      typing: "AI टाइप कर रहा है...",
      voiceInput: "आवाज़ इनपुट",
      listening: "सुन रहा हूं...",
      confidence: "विश्वास"
    },
    bn: {
      name: "বাংলা",
      flag: "🇧🇩",
      greeting: "নমস্কার! আমি আপনার AI স্বাস্থ্য সহায়ক। আমি আপনার উপসর্গের ভিত্তিতে সঠিক বিশেষজ্ঞ খুঁজে পেতে সাহায্য করতে পারি। আপনি কি কি উপসর্গ অনুভব করছেন?",
      askAge: "আপনি কি আমাকে আপনার বয়স বলতে পারেন? এটি আমাকে আরও ভাল সুপারিশ দিতে সহায়তা করে।",
      askGender: "আপনার লিঙ্গ কি? (পুরুষ/মহিলা/অন্যান্য)",
      askDuration: "আপনি কতদিন ধরে এই উপসর্গগুলি অনুভব করছেন?",
      askSeverity: "১-১০ এর মাপকাঠিতে, আপনি আপনার উপসর্গের তীব্রতা কীভাবে রেট করবেন?",
      analyzing: "আপনার উপসর্গ বিশ্লেষণ করছি...",
      recommendation: "আপনার উপসর্গের ভিত্তিতে, আমি পরামর্শ দিচ্ছি যে আপনি পরামর্শ নিন:",
      bookAppointment: "অ্যাপয়েন্টমেন্ট বুক করুন",
      startOver: "আবার শুরু করুন",
      placeholder: "এখানে আপনার উপসর্গ লিখুন...",
      send: "পাঠান",
      language: "ভাষা",
      close: "বন্ধ করুন",
      typing: "AI টাইপ করছে...",
      voiceInput: "ভয়েস ইনপুট",
      listening: "শুনছি...",
      confidence: "আত্মবিশ্বাস"
    },
    te: {
      name: "తెలుగు",
      flag: "🇮🇳",
      greeting: "నమస్కారం! నేను మీ AI ఆరోగ్య సహాయకుడిని। మీ లక్షణాల ఆధారంగా సరైన నిపుణుడిని కనుగొనడంలో నేను మీకు సహాయం చేయగలను. మీరు ఏ లక్షణాలను అనుభవిస్తున్నారు?",
      askAge: "మీ వయస్సు ఎంత అని చెప్పగలరా? ఇది మంచి సిఫార్సులు ఇవ్వడంలో నాకు సహాయపడుతుంది।",
      askGender: "మీ లింగం ఏమిటి? (మగ/ఆడ/ఇతర)",
      askDuration: "మీరు ఎంతకాలంగా ఈ లక్షణాలను అనుభవిస్తున్నారు?",
      askSeverity: "1-10 స్కేలులో, మీ లక్షణాల తీవ్రతను ఎలా రేట్ చేస్తారు?",
      analyzing: "మీ లక్షణాలను విశ్లేషిస్తున్నాను...",
      recommendation: "మీ లక్షణాల ఆధారంగా, నేను సలహా ఇస్తున్నాను:",
      bookAppointment: "అపాయింట్మెంట్ బుక్ చేయండి",
      startOver: "మళ్లీ ప్రారంభించండి",
      placeholder: "ఇక్కడ మీ లక్షణాలను టైప్ చేయండి...",
      send: "పంపండి",
      language: "భాష",
      close: "మూసివేయండి",
      typing: "AI టైప్ చేస్తోంది...",
      voiceInput: "వాయిస్ ఇన్పుట్",
      listening: "వింటున్నాను...",
      confidence: "విశ్వాసం"
    },
    mr: {
      name: "मराठी",
      flag: "🇮🇳",
      greeting: "नमस्कार! मी तुमचा AI आरोग्य सहाय्यक आहे. तुमच्या लक्षणांच्या आधारावर योग्य तज्ञ शोधण्यात मी तुमची मदत करू शकतो. तुम्हाला कोणती लक्षणे जाणवत आहेत?",
      askAge: "तुम्ही मला तुमचे वय सांगू शकाल का? यामुळे मला चांगल्या शिफारसी देण्यास मदत होते.",
      askGender: "तुमचे लिंग काय आहे? (पुरुष/स्त्री/इतर)",
      askDuration: "तुम्हाला ही लक्षणे किती काळापासून जाणवत आहेत?",
      askSeverity: "1-10 च्या स्केलवर, तुम्ही तुमच्या लक्षणांची तीव्रता कशी रेट कराल?",
      analyzing: "तुमच्या लक्षणांचे विश्लेषण करत आहे...",
      recommendation: "तुमच्या लक्षणांच्या आधारावर, मी शिफारस करतो:",
      bookAppointment: "अपॉइंटमेंट बुक करा",
      startOver: "पुन्हा सुरू करा",
      placeholder: "तुमची लक्षणे इथे टाइप करा...",
      send: "पाठवा",
      language: "भाषा",
      close: "बंद करा",
      typing: "AI टाइप करत आहे...",
      voiceInput: "आवाज इनपुट",
      listening: "ऐकत आहे...",
      confidence: "विश्वास"
    },
    ta: {
      name: "தமிழ்",
      flag: "🇮🇳",
      greeting: "வணக்கம்! நான் உங்கள் AI சுகாதார உதவியாளர். உங்கள் அறிகுறிகளின் அடிப்படையில் சரியான நிபுணரைக் கண்டறிய நான் உங்களுக்கு உதவ முடியும். நீங்கள் என்ன அறிகுறிகளை அனுபவிக்கிறீர்கள்?",
      askAge: "உங்கள் வயதைச் சொல்ல முடியுமா? இது சிறந்த பரிந்துரைகளை வழங்க எனக்கு உதவுகிறது.",
      askGender: "உங்கள் பாலினம் என்ன? (ஆண்/பெண்/பிற)",
      askDuration: "இந்த அறிகுறிகளை எவ்வளவு காலமாக அனுபவித்து வருகிறீர்கள்?",
      askSeverity: "1-10 அளவில், உங்கள் அறிகுறிகளின் தீவிரத்தை எவ்வாறு மதிப்பிடுவீர்கள்?",
      analyzing: "உங்கள் அறிகுறிகளை பகுப்பாய்வு செய்கிறேன்...",
      recommendation: "உங்கள் அறிகுறிகளின் அடிப்படையில், நான் பரிந்துரைக்கிறேன்:",
      bookAppointment: "சந்திப்பு பதிவு செய்க",
      startOver: "மீண்டும் தொடங்கவும்",
      placeholder: "உங்கள் அறிகுறிகளை இங்கே தட்டச்சு செய்யுங்கள்...",
      send: "அனுப்பவும்",
      language: "மொழி",
      close: "மூடவும்",
      typing: "AI தட்டச்சு செய்கிறது...",
      voiceInput: "குரல் உள்ளீடு",
      listening: "கேட்கிறது...",
      confidence: "நம்பிக்கை"
    },
    gu: {
      name: "ગુજરાતી",
      flag: "🇮🇳",
      greeting: "નમસ્તે! હું તમારો AI આરોગ્ય સહાયક છું. હું તમારા લક્ષણોના આધારે યોગ્ય નિષ્ણાત શોધવામાં તમારી મદદ કરી શકું છું. તમે કયા લક્ષણો અનુભવો છો?",
      askAge: "તમે મને તમારી ઉંમર કહી શકો છો? આ મને વધુ સારી ભલામણો આપવામાં મદદ કરે છે.",
      askGender: "તમારું લિંગ શું છે? (પુરુષ/સ્ત્રી/અન્ય)",
      askDuration: "તમે આ લક્ષણો કેટલા સમયથી અનુભવો છો?",
      askSeverity: "1-10 ના સ્કેલ પર, તમે તમારા લક્ષણોની ગંભીરતાને કેવી રીતે રેટ કરશો?",
      analyzing: "તમારા લક્ષણોનું વિશ્લેષણ કરું છું...",
      recommendation: "તમારા લક્ષણોના આધારે, હું ભલામણ કરું છું:",
      bookAppointment: "એપોઇન્ટમેન્ટ બુક કરો",
      startOver: "ફરી શરુ કરો",
      placeholder: "અહીં તમારા લક્ષણો લખો...",
      send: "મોકલો",
      language: "ભાષા",
      close: "બંધ કરો",
      typing: "AI ટાઇપ કરી રહ્યું છે...",
      voiceInput: "વૉઇસ ઇનપુટ",
      listening: "સાંભળી રહ્યું છે...",
      confidence: "વિશ્વાસ"
    },
    kn: {
      name: "ಕನ್ನಡ",
      flag: "🇮🇳",
      greeting: "ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ AI ಆರೋಗ್ಯ ಸಹಾಯಕ. ನಿಮ್ಮ ರೋಗಲಕ್ಷಣಗಳ ಆಧಾರದ ಮೇಲೆ ಸರಿಯಾದ ತಜ್ಞರನ್ನು ಕಂಡುಹಿಡಿಯಲು ನಾನು ನಿಮಗೆ ಸಹಾಯ ಮಾಡಬಹುದು. ನೀವು ಯಾವ ರೋಗಲಕ್ಷಣಗಳನ್ನು ಅನುಭವಿಸುತ್ತಿದ್ದೀರಿ?",
      askAge: "ನಿಮ್ಮ ವಯಸ್ಸು ಎಷ್ಟು ಎಂದು ಹೇಳಬಹುದೇ? ಇದು ಉತ್ತಮ ಶಿಫಾರಸುಗಳನ್ನು ನೀಡಲು ನನಗೆ ಸಹಾಯ ಮಾಡುತ್ತದೆ.",
      askGender: "ನಿಮ್ಮ ಲಿಂಗ ಏನು? (ಪುರುಷ/ಮಹಿಳೆ/ಇತರೆ)",
      askDuration: "ನೀವು ಎಷ್ಟು ಕಾಲದಿಂದ ಈ ರೋಗಲಕ್ಷಣಗಳನ್ನು ಅನುಭವಿಸುತ್ತಿದ್ದೀರಿ?",
      askSeverity: "1-10 ಪ್ರಮಾಣದಲ್ಲಿ, ನಿಮ್ಮ ರೋಗಲಕ್ಷಣಗಳ ತೀವ್ರತೆಯನ್ನು ನೀವು ಹೇಗೆ ರೇಟ್ ಮಾಡುತ್ತೀರಿ?",
      analyzing: "ನಿಮ್ಮ ರೋಗಲಕ್ಷಣಗಳನ್ನು ವಿಶ್ಲೇಷಿಸುತ್ತಿದ್ದೇನೆ...",
      recommendation: "ನಿಮ್ಮ ರೋಗಲಕ್ಷಣಗಳ ಆಧಾರದ ಮೇಲೆ, ನಾನು ಶಿಫಾರಸು ಮಾಡುತ್ತೇನೆ:",
      bookAppointment: "ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬುಕ್ ಮಾಡಿ",
      startOver: "ಮತ್ತೆ ಪ್ರಾರಂಭಿಸಿ",
      placeholder: "ಇಲ್ಲಿ ನಿಮ್ಮ ರೋಗಲಕ್ಷಣಗಳನ್ನು ಟೈಪ್ ಮಾಡಿ...",
      send: "ಕಳುಹಿಸಿ",
      language: "ಭಾಷೆ",
      close: "ಮುಚ್ಚಿ",
      typing: "AI ಟೈಪ್ ಮಾಡುತ್ತಿದೆ...",
      voiceInput: "ಧ್ವನಿ ಇನ್‌ಪುಟ್",
      listening: "ಆಲಿಸುತ್ತಿದೆ...",
      confidence: "ವಿಶ್ವಾಸ"
    },
    or: {
      name: "ଓଡ଼ିଆ",
      flag: "🇮🇳",
      greeting: "ନମସ୍କାର! ମୁଁ ଆପଣଙ୍କର AI ସ୍ୱାସ୍ଥ୍ୟ ସହାୟକ। ଆପଣଙ୍କର ଲକ୍ଷଣ ଆଧାରରେ ଉପଯୁକ୍ତ ବିଶେଷଜ୍ଞ ଖୋଜିବାରେ ମୁଁ ଆପଣଙ୍କୁ ସାହାଯ୍ୟ କରିପାରିବି। ଆପଣ କେଉଁ ଲକ୍ଷଣଗୁଡ଼ିକ ଅନୁଭବ କରୁଛନ୍ତି?",
      askAge: "ଆପଣ ମୋତେ ଆପଣଙ୍କର ବୟସ କହିପାରିବେ କି? ଏହା ମୋତେ ଉତ୍ତମ ପରାମର୍ଶ ଦେବାରେ ସାହାଯ୍ୟ କରେ।",
      askGender: "ଆପଣଙ୍କର ଲିଙ୍ଗ କ'ଣ? (ପୁରୁଷ/ମହିଳା/ଅନ୍ୟ)",
      askDuration: "ଆପଣ କେତେ ସମୟ ଧରି ଏହି ଲକ୍ଷଣଗୁଡ଼ିକ ଅନୁଭବ କରୁଛନ୍ତି?",
      askSeverity: "1-10 ସ୍କେଲରେ, ଆପଣ ଆପଣଙ୍କର ଲକ୍ଷଣଗୁଡ଼ିକର ଗମ୍ଭୀରତାକୁ କେମିତି ରେଟ୍ କରିବେ?",
      analyzing: "ଆପଣଙ୍କର ଲକ୍ଷଣଗୁଡ଼ିକ ବିଶ୍ଳେଷଣ କରୁଛି...",
      recommendation: "ଆପଣଙ୍କର ଲକ୍ଷଣ ଆଧାରରେ, ମୁଁ ପରାମର୍ଶ ଦେଉଛି:",
      bookAppointment: "ଆପଏଣ୍ଟମେଣ୍ଟ ବୁକ୍ କରନ୍ତୁ",
      startOver: "ପୁଣି ଆରମ୍ଭ କରନ୍ତୁ",
      placeholder: "ଏଠାରେ ଆପଣଙ୍କର ଲକ୍ଷଣ ଟାଇପ୍ କରନ୍ତୁ...",
      send: "ପଠାନ୍ତୁ",
      language: "ଭାଷା",
      close: "ବନ୍ଦ କରନ୍ତୁ",
      typing: "AI ଟାଇପ୍ କରୁଛି...",
      voiceInput: "ଭଏସ୍ ଇନପୁଟ୍",
      listening: "ଶୁଣୁଛି...",
      confidence: "ଆତ୍ମବିଶ୍ୱାସ"
    },
    pa: {
      name: "ਪੰਜਾਬੀ",
      flag: "🇮🇳",
      greeting: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਤੁਹਾਡਾ AI ਸਿਹਤ ਸਹਾਇਕ ਹਾਂ। ਮੈਂ ਤੁਹਾਡੇ ਲੱਛਣਾਂ ਦੇ ਆਧਾਰ ਤੇ ਸਹੀ ਮਾਹਰ ਲੱਭਣ ਵਿੱਚ ਤੁਹਾਡੀ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ। ਤੁਸੀਂ ਕਿਹੜੇ ਲੱਛਣ ਮਹਿਸੂਸ ਕਰ ਰਹੇ ਹੋ?",
      askAge: "ਕੀ ਤੁਸੀਂ ਮੈਨੂੰ ਆਪਣੀ ਉਮਰ ਦੱਸ ਸਕਦੇ ਹੋ? ਇਹ ਮੈਨੂੰ ਬਿਹਤਰ ਸਿਫਾਰਿਸ਼ਾਂ ਦੇਣ ਵਿੱਚ ਮਦਦ ਕਰਦਾ ਹੈ।",
      askGender: "ਤੁਹਾਡਾ ਲਿੰਗ ਕੀ ਹੈ? (ਮਰਦ/ਔਰਤ/ਹੋਰ)",
      askDuration: "ਤੁਸੀਂ ਕਿੰਨੇ ਸਮੇਂ ਤੋਂ ਇਹ ਲੱਛਣ ਮਹਿਸੂਸ ਕਰ ਰਹੇ ਹੋ?",
      askSeverity: "1-10 ਦੇ ਪੈਮਾਨੇ ਤੇ, ਤੁਸੀਂ ਆਪਣੇ ਲੱਛਣਾਂ ਦੀ ਗੰਭੀਰਤਾ ਨੂੰ ਕਿਵੇਂ ਰੇਟ ਕਰੋਗੇ?",
      analyzing: "ਤੁਹਾਡੇ ਲੱਛਣਾਂ ਦਾ ਵਿਸ਼ਲੇਸ਼ਣ ਕਰ ਰਿਹਾ ਹਾਂ...",
      recommendation: "ਤੁਹਾਡੇ ਲੱਛਣਾਂ ਦੇ ਆਧਾਰ ਤੇ, ਮੈਂ ਸਿਫਾਰਿਸ਼ ਕਰਦਾ ਹਾਂ:",
      bookAppointment: "ਮੁਲਾਕਾਤ ਬੁੱਕ ਕਰੋ",
      startOver: "ਦੁਬਾਰਾ ਸ਼ੁਰੂ ਕਰੋ",
      placeholder: "ਇੱਥੇ ਆਪਣੇ ਲੱਛਣ ਟਾਈਪ ਕਰੋ...",
      send: "ਭੇਜੋ",
      language: "ਭਾਸ਼ਾ",
      close: "ਬੰਦ ਕਰੋ",
      typing: "AI ਟਾਈਪ ਕਰ ਰਿਹਾ ਹੈ...",
      voiceInput: "ਆਵਾਜ਼ ਇਨਪੁਟ",
      listening: "ਸੁਣ ਰਿਹਾ ਹੈ...",
      confidence: "ਭਰੋਸਾ"
    },
    ml: {
      name: "മലയാളം",
      flag: "🇮🇳",
      greeting: "നമസ്കാരം! ഞാൻ നിങ്ങളുടെ AI ആരോഗ്യ സഹായകനാണ്. നിങ്ങളുടെ ലക്ഷണങ്ങളുടെ അടിസ്ഥാനത്തിൽ ശരിയായ സ്പെഷ്യലിസ്റ്റിനെ കണ്ടെത്താൻ എനിക്ക് നിങ്ങളെ സഹായിക്കാം. നിങ്ങൾ എന്ത് ലക്ഷണങ്ങളാണ് അനുഭവിക്കുന്നത്?",
      askAge: "നിങ്ങളുടെ പ്രായം എത്രയാണെന്ന് എന്നോട് പറയാമോ? ഇത് മികച്ച നിർദ്ദേശങ്ങൾ നൽകാൻ എന്നെ സഹായിക്കുന്നു.",
      askGender: "നിങ്ങളുടെ ലിംഗം എന്താണ്? (പുരുഷൻ/സ്ത്രീ/മറ്റുള്ളവ)",
      askDuration: "നിങ്ങൾ എത്രകാലമായി ഈ ലക്ഷണങ്ങൾ അനുഭവിക്കുന്നു?",
      askSeverity: "1-10 സ്കെയിലിൽ, നിങ്ങളുടെ ലക്ഷണങ്ങളുടെ തീവ്രത നിങ്ങൾ എങ്ങനെ റേറ്റ് ചെയ്യും?",
      analyzing: "നിങ്ങളുടെ ലക്ഷണങ്ങൾ വിശകലനം ചെയ്യുന്നു...",
      recommendation: "നിങ്ങളുടെ ലക്ഷണങ്ങളുടെ അടിസ്ഥാനത്തിൽ, ഞാൻ ശുപാർശ ചെയ്യുന്നു:",
      bookAppointment: "അപ്പോയിന്റ്മെന്റ് ബുക്ക് ചെയ്യുക",
      startOver: "വീണ്ടും ആരംഭിക്കുക",
      placeholder: "നിങ്ങളുടെ ലക്ഷണങ്ങൾ ഇവിടെ ടൈപ്പ് ചെയ്യുക...",
      send: "അയയ്ക്കുക",
      language: "ഭാഷ",
      close: "അടയ്ക്കുക",
      typing: "AI ടൈപ്പ് ചെയ്യുന്നു...",
      voiceInput: "വോയിസ് ഇൻപുട്ട്",
      listening: "കേൾക്കുന്നു...",
      confidence: "ആത്മവിശ്വാസം"
    },
    as: {
      name: "অসমীয়া",
      flag: "🇮🇳",
      greeting: "নমস্কাৰ! মই আপোনাৰ AI স্বাস্থ্য সহায়ক। আপোনাৰ লক্ষণৰ ভিত্তিত উপযুক্ত বিশেষজ্ঞ বিচাৰি উলিওৱাত মই আপোনাক সহায় কৰিব পাৰো। আপুনি কি কি লক্ষণ অনুভৱ কৰিছে?",
      askAge: "আপুনি মোক আপোনাৰ বয়স ক'ব পাৰিবনে? এইটোৱে মোক উন্নত পৰামৰ্শ দিবলৈ সহায় কৰে।",
      askGender: "আপোনাৰ লিংগ কি? (পুৰুষ/মহিলা/অন্যান্য)",
      askDuration: "আপুনি কিমান দিনৰ পৰা এই লক্ষণবোৰ অনুভৱ কৰিছে?",
      askSeverity: "১-১০ স্কেলত, আপুনি আপোনাৰ লক্ষণৰ তীব্ৰতা কেনেকৈ ৰেট কৰিব?",
      analyzing: "আপোনাৰ লক্ষণ বিশ্লেষণ কৰি আছোঁ...",
      recommendation: "আপোনাৰ লক্ষণৰ ভিত্তিত, মই পৰামৰ্শ দিওঁ:",
      bookAppointment: "এপইণ্টমেণ্ট বুক কৰক",
      startOver: "পুনৰ আৰম্ভ কৰক",
      placeholder: "ইয়াত আপোনাৰ লক্ষণ টাইপ কৰক...",
      send: "পঠিয়াওক",
      language: "ভাষা",
      close: "বন্ধ কৰক",
      typing: "AI টাইপ কৰি আছে...",
      voiceInput: "ভইচ ইনপুট",
      listening: "শুনি আছে...",
      confidence: "আস্থা"
    }
  };

  // Symptom to specialist mapping with AI-like analysis
  const symptomAnalysis = {
    // Cardiology
    'chest pain': 'Cardiology',
    'heart palpitations': 'Cardiology',
    'shortness of breath': 'Cardiology',
    'chest tightness': 'Cardiology',
    'irregular heartbeat': 'Cardiology',

    // Neurology
    'headache': 'Neurology',
    'migraine': 'Neurology',
    'dizziness': 'Neurology',
    'memory problems': 'Neurology',
    'seizure': 'Neurology',
    'numbness': 'Neurology',

    // Gastroenterology
    'stomach pain': 'Gastroenterology',
    'nausea': 'Gastroenterology',
    'vomiting': 'Gastroenterology',
    'diarrhea': 'Gastroenterology',
    'constipation': 'Gastroenterology',
    'heartburn': 'Gastroenterology',

    // Orthopedics
    'joint pain': 'Orthopedics',
    'back pain': 'Orthopedics',
    'muscle pain': 'Orthopedics',
    'bone pain': 'Orthopedics',
    'fracture': 'Orthopedics',

    // Dermatology
    'skin rash': 'Dermatology',
    'acne': 'Dermatology',
    'skin lesion': 'Dermatology',
    'itching': 'Dermatology',
    'hair loss': 'Dermatology',

    // ENT
    'sore throat': 'ENT',
    'ear pain': 'ENT',
    'hearing loss': 'ENT',
    'nasal congestion': 'ENT',
    'voice changes': 'ENT',

    // General Medicine (default)
    'fever': 'General Medicine',
    'fatigue': 'General Medicine',
    'weight loss': 'General Medicine',
    'weight gain': 'General Medicine',
    'cough': 'General Medicine'
  };

  const specialistInfo = {
    'Cardiology': {
      name: 'Cardiologist',
      description: 'Heart and cardiovascular system specialist',
      urgency: 'high'
    },
    'Neurology': {
      name: 'Neurologist',
      description: 'Brain and nervous system specialist',
      urgency: 'high'
    },
    'Gastroenterology': {
      name: 'Gastroenterologist',
      description: 'Digestive system specialist',
      urgency: 'medium'
    },
    'Orthopedics': {
      name: 'Orthopedic Surgeon',
      description: 'Bone, joint, and muscle specialist',
      urgency: 'medium'
    },
    'Dermatology': {
      name: 'Dermatologist',
      description: 'Skin, hair, and nail specialist',
      urgency: 'low'
    },
    'ENT': {
      name: 'ENT Specialist',
      description: 'Ear, nose, and throat specialist',
      urgency: 'medium'
    },
    'General Medicine': {
      name: 'General Physician',
      description: 'Primary care doctor for general health issues',
      urgency: 'low'
    }
  };

  useEffect(() => {
    if (isVisible && messages.length === 0) {
      initializeChat();
    }
  }, [isVisible, language]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const initializeChat = () => {
    const welcomeMessage = {
      id: Date.now(),
      text: translations[language].greeting,
      sender: 'ai',
      timestamp: new Date()
    };
    setMessages([welcomeMessage]);
    setCurrentStep('symptoms');
  };

  const analyzeSymptoms = async (symptomText, userInfo = {}) => {
    try {
      const token = localStorage.getItem('token'); // Get auth token
      
      // Prepare headers - only add Authorization if token exists
      const headers = {
        'Content-Type': 'application/json'
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await axios.post(`${API_BASE_URL}/ai/analyze-symptoms`, {
        symptoms: symptomText,
        age: userInfo.age,
        gender: userInfo.gender,
        duration: userInfo.duration,
        severity: userInfo.severity,
        language: language
      }, {
        headers
      });

      if (response.data.success) {
        return {
          symptoms: response.data.data.detectedSymptoms?.map(s => s.symptom || s) || [],
          recommendations: response.data.data.recommendations?.map(r => r.specialty || r) || [],
          confidence: response.data.data.confidence || 0.5,
          personalizedAdvice: response.data.data.personalizedAdvice,
          disclaimer: response.data.data.disclaimer,
          urgency: response.data.data.urgency || 'medium'
        };
      } else {
        throw new Error('Analysis failed');
      }
    } catch (error) {
      console.error('API Analysis Error:', error);
      console.log('Error details:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
        symptomText: symptomText,
        language: language
      });
      // Fallback to local analysis if API fails
      return analyzeSymptomsFallback(symptomText);
    }
  };

  const analyzeSymptomsFallback = (symptomText) => {
    const text = symptomText.toLowerCase();
    const detectedSymptoms = [];
    const recommendations = [];

    // Hindi to English symptom mapping for fallback
    const hindiSymptomMap = {
      'bukhar': 'fever',
      'बुखार': 'fever',
      'sir dard': 'headache',
      'सिर दर्द': 'headache',
      'pet dard': 'stomach pain',
      'पेट दर्द': 'stomach pain',
      'khasi': 'cough',
      'खासी': 'cough',
      'saans lene mein takleef': 'difficulty breathing',
      'सांस लेने में तकलीफ': 'shortness of breath',
      'chakkar ana': 'dizziness',
      'चक्कर आना': 'dizziness',
      'ulti': 'vomiting',
      'उल्टी': 'vomiting',
      'loose motion': 'diarrhea',
      'दस्त': 'diarrhea',
      'chest pain': 'chest pain',
      'सीने में दर्द': 'chest pain'
    };

    // Translate Hindi terms to English
    let translatedText = text;
    Object.entries(hindiSymptomMap).forEach(([hindi, english]) => {
      if (text.includes(hindi)) {
        translatedText = translatedText.replace(hindi, english);
      }
    });

    // Simple keyword matching as fallback
    Object.keys(symptomAnalysis).forEach(symptom => {
      if (translatedText.includes(symptom) || text.includes(symptom)) {
        detectedSymptoms.push(symptom);
        const specialization = symptomAnalysis[symptom];
        if (!recommendations.includes(specialization)) {
          recommendations.push(specialization);
        }
      }
    });

    if (recommendations.length === 0) {
      recommendations.push('General Medicine');
    }

    return {
      symptoms: detectedSymptoms,
      recommendations: recommendations,
      confidence: detectedSymptoms.length > 0 ? 0.6 : 0.3,
      personalizedAdvice: `Based on your symptoms, I recommend consulting with ${recommendations.length > 0 ? recommendations[0] : 'a General Physician'}.`,
      disclaimer: 'This analysis is for informational purposes only. Please consult a healthcare professional.',
      urgency: 'medium'
    };
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage = {
      id: Date.now(),
      text: inputMessage,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    // Simulate AI processing time
    await new Promise(resolve => setTimeout(resolve, 1000));

    let aiResponse = '';
    let nextStep = currentStep;

    switch (currentStep) {
      case 'symptoms':
        const analysis = await analyzeSymptoms(inputMessage, userInfo);
        setSymptoms(analysis.symptoms);
        
        if (analysis && analysis.recommendations && analysis.recommendations.length > 0) {
          aiResponse = translations[language].analyzing;
          nextStep = 'recommendation';
          
          // Add recommendation after a delay
          setTimeout(() => {
            const recommendationMessage = {
              id: Date.now() + 1,
              text: analysis.personalizedAdvice || translations[language].recommendation,
              sender: 'ai',
              timestamp: new Date(),
              recommendations: analysis.recommendations,
              disclaimer: analysis.disclaimer,
              confidence: analysis.confidence
            };
            setMessages(prev => [...prev, recommendationMessage]);
          }, 1500);
        } else {
          aiResponse = translations[language].askAge;
          nextStep = 'age';
        }
        break;
        
      case 'age':
        setUserInfo(prev => ({ ...prev, age: inputMessage }));
        aiResponse = translations[language].askGender;
        nextStep = 'gender';
        break;
        
      case 'gender':
        setUserInfo(prev => ({ ...prev, gender: inputMessage }));
        aiResponse = translations[language].askDuration;
        nextStep = 'duration';
        break;
        
      case 'duration':
        setUserInfo(prev => ({ ...prev, duration: inputMessage }));
        aiResponse = translations[language].askSeverity;
        nextStep = 'severity';
        break;
        
      case 'severity':
        setUserInfo(prev => ({ ...prev, severity: inputMessage }));
        const finalAnalysis = analyzeSymptoms(symptoms.join(' '));
        aiResponse = translations[language].recommendation;
        
        setTimeout(() => {
          const recommendationMessage = {
            id: Date.now() + 1,
            text: aiResponse,
            sender: 'ai',
            timestamp: new Date(),
            recommendations: finalAnalysis.recommendations
          };
          setMessages(prev => [...prev, recommendationMessage]);
        }, 1500);
        
        nextStep = 'complete';
        break;
        
      default:
        aiResponse = translations[language].greeting;
        nextStep = 'symptoms';
    }

    const aiMessage = {
      id: Date.now() + 1,
      text: aiResponse,
      sender: 'ai',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, aiMessage]);
    setCurrentStep(nextStep);
    setInputMessage('');
    setIsLoading(false);
  };

  const handleBookAppointment = (specialization) => {
    navigate(`/doctors?speciality=${specialization}`);
    onClose();
  };

  const handleStartOver = () => {
    setMessages([]);
    setSymptoms([]);
    setUserInfo({});
    setCurrentStep('greeting');
    initializeChat();
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl h-[80vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 rounded-t-lg">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                🤖
              </div>
              <div>
                <h2 className="text-xl font-bold">AI Health Assistant</h2>
                <p className="text-blue-100 text-sm">Find the right specialist for you</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <LanguageSelector language={language} setLanguage={setLanguage} translations={translations} />
              <button
                onClick={onClose}
                className="text-white hover:text-gray-200 text-2xl"
              >
                ×
              </button>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  message.sender === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                <p className="text-sm">{message.text}</p>
                
                {/* Recommendations */}
                {message.recommendations && (
                  <div className="mt-3 space-y-2">
                    {/* Confidence Indicator */}
                    {message.confidence && (
                      <div className="bg-blue-50 rounded-lg p-2 mb-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-blue-800">AI Confidence</span>
                          <div className="flex items-center">
                            <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                              <div 
                                className="bg-blue-600 h-2 rounded-full transition-all"
                                style={{ width: `${message.confidence * 100}%` }}
                              ></div>
                            </div>
                            <span className="text-sm font-semibold text-blue-800">
                              {Math.round(message.confidence * 100)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {message.recommendations.map((spec, index) => {
                      const info = specialistInfo[spec];
                      return (
                        <div key={index} className="bg-white rounded-lg p-3 border">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-semibold text-gray-800">{info.name}</h4>
                              <p className="text-sm text-gray-600">{info.description}</p>
                              <span
                                className={`inline-block px-2 py-1 rounded-full text-xs font-medium mt-2 ${
                                  info.urgency === 'high'
                                    ? 'bg-red-100 text-red-800'
                                    : info.urgency === 'medium'
                                    ? 'bg-yellow-100 text-yellow-800'
                                    : 'bg-green-100 text-green-800'
                                }`}
                              >
                                {info.urgency} priority
                              </span>
                            </div>
                            <button
                              onClick={() => handleBookAppointment(spec)}
                              className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
                            >
                              {translations[language].bookAppointment}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    
                    {/* Disclaimer */}
                    {message.disclaimer && (
                      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-3 mt-3">
                        <div className="flex">
                          <div className="ml-3">
                            <p className="text-xs text-yellow-700">
                              ⚠️ <strong>Disclaimer:</strong> {message.disclaimer}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <button
                      onClick={handleStartOver}
                      className="w-full mt-3 bg-gray-200 text-gray-800 py-2 px-4 rounded hover:bg-gray-300"
                    >
                      {translations[language].startOver}
                    </button>
                  </div>
                )}
                
                <p className="text-xs mt-1 opacity-70">
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))}
          
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 text-gray-800 px-4 py-2 rounded-lg">
                <div className="flex items-center space-x-2">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                  <span className="text-sm">{translations[language].typing}</span>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Enhanced Input with Voice */}
        <div className="border-t p-4 bg-gray-50">
          {isListening && (
            <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                <span className="text-red-700 text-sm font-medium">{translations[language].listening}</span>
                <div className="flex space-x-1 ml-4">
                  <div className="w-1 h-4 bg-red-400 rounded animate-pulse" style={{ animationDelay: '0s' }}></div>
                  <div className="w-1 h-6 bg-red-500 rounded animate-pulse" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-1 h-8 bg-red-600 rounded animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-1 h-6 bg-red-500 rounded animate-pulse" style={{ animationDelay: '0.3s' }}></div>
                  <div className="w-1 h-4 bg-red-400 rounded animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                </div>
              </div>
            </div>
          )}
          <div className="flex space-x-2">
            <div className="flex-1 relative">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={translations[language].placeholder}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 pr-12 focus:outline-none focus:ring-3 focus:ring-blue-500 focus:border-transparent text-lg transition-all"
                disabled={isLoading || isListening}
              />
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <VoiceInput 
                  onVoiceInput={setInputMessage} 
                  language={language} 
                  translations={translations}
                  isListening={isListening}
                  setIsListening={setIsListening}
                />
              </div>
            </div>
            <button
              onClick={handleSendMessage}
              disabled={isLoading || (!inputMessage.trim() && !isListening)}
              className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-8 py-3 rounded-xl hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg font-semibold"
            >
              <div className="flex items-center space-x-2">
                <span>{translations[language].send}</span>
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                </svg>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AISymptomChecker;
