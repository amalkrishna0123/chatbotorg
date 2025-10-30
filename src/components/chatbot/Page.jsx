"use client"

// Page.jsx (fixed)
import { useEffect, useRef, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Paperclip, Mic, Send, Square } from "lucide-react"
import chatbg from "../../assets/chatbg.webp"
import mobChat from "../../assets/mobchat.jpg"
import { RiRobot3Fill } from "react-icons/ri";
import { Dialog } from '@headlessui/react';
import ChatHeader from "./ChatHeader"
import { Package, Zap, DollarSign, Check, Sparkles, Award } from 'lucide-react';

function Button({ children, onClick, className = "", variant = "default", size = "md", ...props }) {
  const base = "inline-flex items-center justify-center transition-all duration-200 hover:scale-105"
  const sizes = { sm: "px-3 py-2 text-sm", md: "px-4 py-3 text-base" }
  const variants = {
    default: "bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl shadow-lg hover:shadow-xl",
    ghost: "bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl",
    primary: "bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl shadow-lg hover:shadow-xl",
  }
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  )
}

// Typing indicator component
function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="flex items-center space-x-2 p-4"
    >
      <div className="flex space-x-1">
        <motion.div
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 0.6, repeat: Number.POSITIVE_INFINITY, delay: 0 }}
          className="w-2 h-2 bg-gray-400 rounded-full"
        />
        <motion.div
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 0.6, repeat: Number.POSITIVE_INFINITY, delay: 0.2 }}
          className="w-2 h-2 bg-gray-400 rounded-full"
        />
        <motion.div
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 0.6, repeat: Number.POSITIVE_INFINITY, delay: 0.4 }}
          className="w-2 h-2 bg-gray-400 rounded-full"
        />
      </div>
      <span className="text-sm text-gray-500">Assistant is typing...</span>
    </motion.div>
  )
}

// Tooltip component for button labels
function Tooltip({ children, label }) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <div className="relative" onMouseEnter={() => setIsVisible(true)} onMouseLeave={() => setIsVisible(false)}>
      {children}
      <AnimatePresence>
        {isVisible && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-xs rounded whitespace-nowrap z-10"
          >
            {label}
            <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-800" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function InsuranceFlowPage() {
  // Chat / flow state
  const [messages, setMessages] = useState([])
  const [options, setOptions] = useState([])
  const [sessionId, setSessionId] = useState(() => {
    const savedSession = localStorage.getItem("insurance_session_id");
    if (savedSession) {
      console.log("📁 Restored session from localStorage:", savedSession);
    }
    return savedSession || null;
  });

  const [isProcessing, setIsProcessing] = useState(false)
  const [currentStep, setCurrentStep] = useState("start")
  const [emiratesRecord, setEmiratesRecord] = useState(null)
  const [fileProcessingLabel, setFileProcessingLabel] = useState("") // single slideshow label for file upload
  const [uploadingSide, setUploadingSide] = useState(null)
  const [missingFieldsQueue, setMissingFieldsQueue] = useState([])
  const [currentMissingValue, setCurrentMissingValue] = useState("")
  const [recordId, setRecordId] = useState(null)
  const [isRecording, setIsRecording] = useState(false)
  const [showTyping, setShowTyping] = useState(false)
  const [messageInput, setMessageInput] = useState("")
  const [nextUploadSide, setNextUploadSide] = useState("front")
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [missingFieldInputMode, setMissingFieldInputMode] = useState(false) // controls whether to show the text input for missing fields

  const mediaRecorderRef = useRef(null)
  const recordedChunksRef = useRef([])
  const fileInputRef = useRef(null)
  const backFileInputRef = useRef(null)
  const messagesEndRef = useRef(null)
  const fileProgressTimeoutsRef = useRef([])

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isVerified, setIsVerified] = useState('')
  const [authError, setAuthError] = useState('');
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const getIcon = (index) => {
    const icons = [Award, Sparkles, Zap, Package];
    const Icon = icons[index % icons.length];
    return <Icon className="w-4 h-4" />;
  };


  // Store session ID more reliably
  const storeSessionId = (newSessionId) => {
    if (newSessionId && newSessionId !== sessionId) {
      console.log("💾 Storing new session ID:", newSessionId);
      localStorage.setItem("insurance_session_id", newSessionId);
      setSessionId(newSessionId);
    }
  };

  useEffect(() => {
    // Don't check authentication immediately on page load
    // Instead, we'll check it only when user answers "Yes" to the insurance question
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, fileProcessingLabel])


  useEffect(() => {
    checkAuthentication();
  }, []);

  const checkAuthentication = async () => {
  try {
    // Try to make an API call to check if user is authenticated
    const response = await fetch('/api/insurance-chat/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_text: '', session_id: sessionId })
    });
    
    const data = await response.json();
    if (data.error && data.login_required) {
      setIsLoginModalOpen(true);
    } else {
      setIsAuthenticated(true);
    }
  } catch (error) {
    setIsLoginModalOpen(true);
  }
};

// Session recovery function
const recoverSession = async () => {
  if (!sessionId) return null;
  
  try {
    console.log("🔍 Attempting session recovery for:", sessionId);
    const response = await fetch("/api/get-session/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: sessionId }),
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log("✅ Session recovered:", data);
      return data;
    } else {
      console.log("❌ Session not found, creating new one");
      return null;
    }
  } catch (error) {
    console.error("❌ Session recovery failed:", error);
    return null;
  }
};


useEffect(() => {
  const initializeSession = async () => {
    if (sessionId) {
      const recovered = await recoverSession();
      if (recovered && recovered.chat_session) {
        setCurrentStep(recovered.chat_session.step || "start");
        if (recovered.emirates_record) {
          setEmiratesRecord(recovered.emirates_record);
          setRecordId(recovered.emirates_record.id);
        }
        // Don't restart the flow if we have a valid session
        return;
      }
    }
    
    // Only start fresh if no valid session exists
    console.log("🚀 Starting new session flow");
    setShowTyping(true);
    sendChatToBackend("", true);
  };

  initializeSession();
}, []);



  // Page.jsx - Modify the useEffect
useEffect(() => {
  // Only load session if verified
  if (isVerified && sessionId) {
    fetch("/api/get-session/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: sessionId }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.chat_session) {
          setCurrentStep(data.chat_session.step || "start");
          // If there's an existing emirates record, show it
          if (data.emirates_record) {
            setEmiratesRecord(data.emirates_record);
            setRecordId(data.emirates_record.id);
          }
        }
      })
      .catch((err) => {
        console.warn("get-session failed:", err);
      });
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [isVerified]);

  // display helper with typing effect and dedupe identical consecutive messages
  const pushMessage = (text, from = "bot", typingDelay = 2000) => {
    if (from === "bot") {
      setShowTyping(true)
      setTimeout(() => {
        setShowTyping(false)
        setMessages((prev) => {
          const last = prev[prev.length - 1]
          // don't append if identical consecutive message exists
          if (last && last.from === "bot" && last.text === text) return prev
          return [...prev, { id: Date.now() + Math.random(), from, text }]
        })
      }, typingDelay)
    } else {
      setMessages((prev) => {
        const last = prev[prev.length - 1]
        if (last && last.from === "user" && last.text === text) return prev
        return [...prev, { id: Date.now() + Math.random(), from, text }]
      })
    }
  }

  // Small helper when we previously used to push multiple upload messages — now replaced with fileProcessingLabel slideshow
  const pushUploadProgress = (text) => {
    // kept for backward compatibility but no longer pushes separate chat messages
    setFileProcessingLabel(text)
  }

  const formatEmiratesData = (data) => {
    const formatted = Object.entries(data)
      .filter(([key, value]) => value && key !== "missing_fields")
      .map(([key, value]) => {
        const label = key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
        return `${label}: ${value}`
      })
      .join("\n")
    return formatted
  }

  useEffect(() => {
    // on mount, if we have sessionId try to load session state
    if (sessionId) {
      fetch("/api/get-session/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.chat_session) {
            setCurrentStep(data.chat_session.step || "start")
            // If there's an existing emirates record, show it
            if (data.emirates_record) {
              setEmiratesRecord(data.emirates_record)
              setRecordId(data.emirates_record.id)
            }
          }
        })
        .catch((err) => {
          console.warn("get-session failed:", err)
        })
    } else {
      // start the flow by calling /api/insurance-chat/ with empty session -> backend will create session
      sendChatToBackend("", true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Core: send a user text to insurance-chat endpoint
  async function sendChatToBackend(user_text = "", createIfMissing = false) {
    try {
      // 🧩 If user is currently answering a missing field question, save it directly
      if (missingFieldInputMode && missingFieldsQueue.length > 0) {
        const currentField = missingFieldsQueue[0];
        await handleSaveMissingField(currentField, user_text);
        return;
      }

      // hide previous quick options while fetching and showing typing
      setShowTyping(true);
      setOptions([]);

      const payload = { user_text, session_id: sessionId };
      const res = await fetch("/api/insurance-chat/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      // backend returns reply, options, session_id
      if (data.session_id) {
        localStorage.setItem("insurance_session_id", data.session_id);
        setSessionId(data.session_id);
      }

      // If backend provided a reply (bot text), show it with typing and delay the options until typing completes
      if (data.reply) {
        setShowTyping(false);
        pushMessage(data.reply, "bot");

        // delay showing quick options for a smooth feel
        setTimeout(() => {
          setOptions(data.options || []);
        }, 2000);
      } else {
        setShowTyping(false);
        setOptions(data.options || []);
      }

      if (data.session_id) {
        localStorage.setItem("insurance_session_id", data.session_id);
        setSessionId(data.session_id);
      }

      // set step (best-effort)
      if (data.step) {
        setCurrentStep(data.step);
      } else {
        // derive step changes from known replies
        if (
          data.reply &&
          data.reply
            .toLowerCase()
            .includes("please upload the insured person's valid emirates id front")
        ) {
          setCurrentStep("awaiting_id_frontside");
        }
        // else if (data.reply && data.reply.toLowerCase().includes("please upload the back side")) {
        //   setCurrentStep("awaiting_id_backside");
        // }
      }
    } catch (err) {
      console.error("sendChatToBackend error", err);
    }
  }


  // option click (Yes/No, Employee/Depender, salary choices etc.)
  const handleOptionClick = (opt) => {
    pushMessage(opt, "user");
    setOptions([]);

    // ✅ Handle family sponsor flow
    if (
      currentStep === "awaiting_sponsor_name" ||
      messages[messages.length - 2]?.text?.toLowerCase()?.includes("family sponsor")
    ) {
      if (opt.toLowerCase() === "yes") {
        pushMessage("Please provide the Family Sponsor name", "bot");
        setMissingFieldInputMode(true);
        setMissingFieldsQueue(["family_sponsor_name"]);
        return;
      } else {
        pushMessage("Thank you! Now let's proceed with your insurance application.", "bot");
        setCurrentStep("complete");
        return;
      }
    }

    // ✅ Handle "yes" (but not sponsor flow)
    if (opt.toLowerCase() === "yes") {
      sendChatToBackend(opt);
      return;
    }

    // ✅ Handle login modal when choosing role
    if (["employee", "depender"].includes(opt.toLowerCase()) && !isAuthenticated) {
      setIsLoginModalOpen(true);
    } else {
      sendChatToBackend(opt);
    }
  };

  // ---------- File upload handling ----------
  async function handleFileUpload(file, side = null) {
    if (!file || !sessionId) {
      pushMessage("Upload failed: missing file or session.", "bot");
      return;
    }

    setIsProcessing(true);
    pushMessage("Uploading Emirates ID...", "user");

    fileProgressTimeoutsRef.current.forEach((t) => clearTimeout(t));
    fileProgressTimeoutsRef.current = [];

    setFileProcessingLabel("Uploading File");
    const t1 = setTimeout(() => setFileProcessingLabel("Reading..."), 1600);
    const t2 = setTimeout(() => setFileProcessingLabel("Processing..."), 3200);
    fileProgressTimeoutsRef.current.push(t1, t2);

    const form = new FormData();
    form.append("file", file);
    form.append("session_id", sessionId);

    const controller = new AbortController();
    const TIMEOUT_MS = 45000;
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const raw = await fetch("/api/emirates-id/", {
        method: "POST",
        body: form,
        signal: controller.signal,
      });

      if (!raw.ok) {
        const text = await raw.text().catch(() => "");
        pushMessage(
          "Server failed to process file: " + (text || raw.statusText || raw.status),
          "bot"
        );
        console.error("HTTP error while uploading file:", raw.status, text);
        return;
      }

      const res = await raw.json();

      if (res.error) {
        pushMessage("Server failed to process file: " + res.error, "bot");
        console.error(res.error);
        return;
      }

      // ✅ Store record ID
      if (res.id) setRecordId(res.id);

      // ✅ Display extracted fields
      if (res.fields && Object.keys(res.fields).length > 0) {
        const displayFields = { ...res.fields };
        delete displayFields.sex;
        delete displayFields.address;

        const formattedData = formatEmiratesData(displayFields);
        pushMessage("✅ Upload Completed! Here's what I found:\n\n" + formattedData, "bot");
      }

      setEmiratesRecord((prev) => ({ ...(prev || {}), ...(res.fields || {}) }));

      // ✅ Don’t show products immediately
      setProducts([]);

      // ✅ Handle mobile first
      if (res.ask_mobile) {
        pushMessage("Please enter your mobile number.", "bot");
        setMissingFieldsQueue(["mobile"]);
        setMissingFieldInputMode(true);
        setCurrentMissingValue("");
        return;
      }

      // ✅ Handle missing fields (if any)
      if (res.missing_fields && res.missing_fields.length > 0) {
        const nextMissing = res.missing_fields[0];
        const pretty = nextMissing.replace(/_/g, " ");
        pushMessage(`Please provide your ${pretty}.`, "bot");
        setMissingFieldsQueue(res.missing_fields);
        setMissingFieldInputMode(true);
        return;
      }

      // ✅ Handle products only after all info complete
      if (res.products && res.products.length > 0) {
        const lines = res.products.map(
          (p, i) => `${i + 1}. ${p.name} — ${p.price} (${p.plan})`
        );
        pushMessage(
          "Based on your Emirates ID and salary, here are the available products:\n\n" +
            lines.join("\n"),
          "bot"
        );
        setProducts(res.products);
        setCurrentStep("complete");
        return;
      }

      // ✅ Handle optional message
      if (res.message) pushMessage(res.message, "bot");

      pushMessage("Emirates ID processed successfully.", "bot");
    } catch (err) {
      console.error("upload error", err);
      if (err.name === "AbortError") {
        pushMessage("File processing timed out. Please try again.", "bot");
      } else {
        pushMessage("File upload failed. Try again.", "bot");
      }
    } finally {
      clearTimeout(timeoutId);
      fileProgressTimeoutsRef.current.forEach((t) => clearTimeout(t));
      fileProgressTimeoutsRef.current = [];
      setFileProcessingLabel("");
      setIsProcessing(false);
    }
  }

  const onFileChange = (e) => {
    const f = e.target.files?.[0]
    if (f) handleFileUpload(f)
    e.target.value = null
  }

  // Called when we must persist a missing field (one-by-one)
  // Called when we must persist a missing field (one-by-one)
  async function handleSaveMissingField(fieldName, value) {
    try {
      // Special-case mobile -> goes to ChatSession via /api/save-mobile/
      if (fieldName === "mobile") {
        const res = await fetch("/api/save-mobile/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: sessionId, mobile: value }),
        });
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Failed to save mobile");
        }

        pushMessage(`Thanks! I've updated your mobile number to ${data?.message?.match(/\+971\d+/)?.[0] || value}.`, "bot");

        // ✅ NEW: Check if products are returned after mobile save
        if (data.products && data.products.length > 0) {
          const lines = data.products.map((p, i) => `${i + 1}. ${p.name} — ${p.price} (${p.plan})`);
          pushMessage(
            "These are the available products. Please choose the right one for you:\n\n" + lines.join("\n"),
            "bot"
          );
          setProducts(data.products);
          setMissingFieldsQueue([]);
          setMissingFieldInputMode(false);
          setCurrentStep("complete");
          return;
        }

        // Move to next missing field in your local queue, if any
        const [, ...rest] = missingFieldsQueue;
        if (rest.length > 0) {
          setMissingFieldsQueue(rest);
          const pretty = rest[0].replace(/_/g, " ");
          pushMessage(`Please provide your ${pretty}.`, "bot");
          setMissingFieldInputMode(true);
        } else {
          setMissingFieldInputMode(false);
          // ✅ NEW: If no more missing fields, trigger products display
          await fetchProductsAfterMobileSave();
        }
        return;
      }

      // Everything else -> use /api/save-missing-field/ (expects record_id + field_name)
      const res = await fetch(`/api/save-missing-field/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ record_id: recordId, field_name: fieldName, value }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to save field");
      }

      pushMessage(`Thanks! I've updated your ${fieldName.replace(/_/g, " ")}.`, "bot");

      // If backend guides us to the next field, follow it
      if (data.next_missing_field) {
        const pretty = data.next_missing_field.replace(/_/g, " ");
        pushMessage(`Please provide your ${pretty}.`, "bot");
        setMissingFieldsQueue([data.next_missing_field]);
        setMissingFieldInputMode(true);
        return;
      }

      // If backend says we're done, show products (if any)
      if (data.products && data.products.length > 0) {
        const lines = data.products.map((p, i) => `${i + 1}. ${p.name} — ${p.price} (${p.plan})`);
        pushMessage(
          "These are the available products. Please choose the right one for you:\n\n" + lines.join("\n"),
          "bot"
        );
        setProducts(data.products);
        setMissingFieldsQueue([]);
        setMissingFieldInputMode(false);
        setCurrentStep("complete");
        return;
      }

      // Otherwise, pop locally to continue with the next missing field
      const [, ...rest] = missingFieldsQueue;
      if (rest.length > 0) {
        setMissingFieldsQueue(rest);
        const pretty = rest[0].replace(/_/g, " ");
        pushMessage(`Please provide your ${pretty}.`, "bot");
        setMissingFieldInputMode(true);
      } else {
        pushMessage("All missing fields updated successfully.", "bot");
        setMissingFieldInputMode(false);
      }
    } catch (err) {
      console.error("saveMissingField error", err);
      pushMessage("Failed to save field, please try again.", "bot");
    }
  }

// ✅ ADD THIS NEW FUNCTION to Page.jsx (add it after the handleSaveMissingField function)
async function fetchProductsAfterMobileSave() {
  try {
    setShowTyping(true);
    
    // Call the insurance-chat endpoint to continue the flow and get products
    const response = await fetch("/api/insurance-chat/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        session_id: sessionId,
        user_text: "continue" 
      }),
    });

    const data = await response.json();
    setShowTyping(false);

    if (data.products && data.products.length > 0) {
      const lines = data.products.map((p, i) => `${i + 1}. ${p.name} — ${p.price} (${p.plan})`);
      pushMessage(
        "Based on your Emirates ID and salary, here are the available products:\n\n" + lines.join("\n"),
        "bot"
      );
      setProducts(data.products);
      setCurrentStep("complete");
    } else if (data.reply) {
      // If there's a regular reply, show it
      pushMessage(data.reply, "bot");
      setOptions(data.options || []);
    }
  } catch (error) {
    console.error("Error fetching products:", error);
    setShowTyping(false);
    pushMessage("Sorry, there was an error fetching available products.", "bot");
  }
}


  // ---------- Voice recording (transcribe) ----------
  const startRecording = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      pushMessage("Recording not supported in this browser.", "bot")
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      recordedChunksRef.current = []
      mr.ondataavailable = (evt) => {
        if (evt.data.size > 0) recordedChunksRef.current.push(evt.data)
      }
      mr.onstop = async () => {
        const blob = new Blob(recordedChunksRef.current, { type: "audio/webm" })
        await sendAudioForTranscription(blob)
        stream.getTracks().forEach((t) => t.stop())
      }
      mediaRecorderRef.current = mr
      mr.start()
      setIsRecording(true)
      pushMessage("Recording started...", "bot")
    } catch (err) {
      console.error("mic error", err)
      pushMessage("Microphone access denied or error.", "bot")
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop()
    }
    setIsRecording(false)
    pushMessage("Recording stopped.", "bot")
  }

  const sendAudioForTranscription = async (audioBlob) => {
    try {
      setIsTranscribing(true)
      pushMessage("Sending audio for transcription...", "user")
      const form = new FormData()
      form.append("file", audioBlob, "voice.webm")
      const res = await fetch("/api/transcribe/", { method: "POST", body: form })
      const data = await res.json()
      if (data.text) {
        pushMessage("Transcription: " + data.text, "bot")
        // feed the transcribed text into the chat flow
        sendChatToBackend(data.text)
      } else {
        pushMessage("Transcription failed.", "bot")
      }
    } catch (err) {
      console.error("transcribe error", err)
      pushMessage("Transcription error.", "bot")
    } finally {
      setIsTranscribing(false)
    }
  }

  const handleSendMessage = async () => {
    if (!messageInput.trim()) return;
    const text = messageInput.trim();
    pushMessage(text, "user");
    setMessageInput("");

    // ✅ If we're waiting for a missing field value (like mobile or DOB)
    if (missingFieldsQueue && missingFieldsQueue.length > 0) {
      const field = missingFieldsQueue[0];
      await handleSaveMissingField(field, text);
      return;
    }

    // ✅ Otherwise, continue normal chat flow
    sendChatToBackend(text);
  };


  // Handle key press in textarea
  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }


  const handleSendOtp = async () => {
  try {
    const response = await fetch('/api/auth/send-otp/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    
    const data = await response.json();
    if (data.error) {
      setAuthError(data.error);
    } else {
      setOtpSent(true);
      setAuthError('');
    }
  } catch (error) {
    setAuthError('Failed to send OTP');
  }
};


const handleVerifyOtp = async () => {
  try {
    const response = await fetch('/api/auth/verify-otp/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp_code: otp })
    });
    
    const data = await response.json();
    if (data.error) {
      setAuthError(data.error);
    } else {
      setIsAuthenticated(true);
      setIsLoginModalOpen(false);
      setAuthError('');
      
      // Update session ID with the one from authentication
      if (data.session_id) {
        setSessionId(data.session_id);
        localStorage.setItem("insurance_session_id", data.session_id);
      }
      
      // Now that user is authenticated, send the "Yes" response to continue the flow
      sendChatToBackend("Yes");
      
      // Load chat history for authenticated user
      loadChatHistory();
    }
  } catch (error) {
    setAuthError('Failed to verify OTP');
  }
};

const loadChatHistory = async () => {
  try {
    const response = await fetch('/api/auth/chat-history/');
    const data = await response.json();
    if (data.chat_sessions && data.chat_sessions.length > 0) {
      // Display chat history to user
      setMessages([{
        id: Date.now(),
        from: 'bot',
        text: `Welcome back! You have ${data.chat_sessions.length} previous chat sessions.`
      }]);
    }
  } catch (error) {
    console.error('Failed to load chat history:', error);
  }
};


  // Tiny spinner used for file processing bubble (matches bot bubble colors)
  function TinySpinner({ size = 10 }) {
    const px = size
    return (
      <span
        aria-hidden
        className="inline-block rounded-full animate-spin"
        style={{
          width: px,
          height: px,
          border: `${Math.max(1, Math.floor(px / 3))}px solid #d1b874`, // light gold
          borderTopColor: "transparent", // creates the spinner effect
        }}
      />
    )
  }


  const handleProductClick = (product) => {
    setSelectedProduct(product);

    // ✅ HIDE PRODUCTS AFTER SELECTION - ADD THIS LINE
    setProducts([]);

    pushMessage(`Selected: ${product.name} (${product.plan})`, "user");

    console.log("🖱️ Product clicked:", product);

    let detailsMessage = `🎯 ${product.name} - ${product.plan}\n\n`;
    detailsMessage += `💰 Price: ${product.price} AED\n`;
    detailsMessage += `📊 Coverage: Basic Medical Insurance\n\n`;

    // ✅ IMPROVED URL CHECK - more robust
    const hasValidUrl = product.url &&
      product.url !== "undefined" &&
      product.url !== "null" &&
      (product.url.startsWith('http') || product.url.startsWith('https'));

    if (hasValidUrl) {
      detailsMessage += `🔗 Plan Details & Application:\n`;
      detailsMessage += `${product.url}\n\n`;
      detailsMessage += `💡 Click the link above to view full details and start your application.`;
    } else {
      // If no URL, provide alternative contact information
      detailsMessage += `🔗 Application Link: Not available\n\n`;
      detailsMessage += `📞 Contact Us: +971-4-123-4567\n`;
      detailsMessage += `📧 Email: applications@gia-insurance-provider.com\n\n`;
      detailsMessage += `Please contact our team directly to apply for this plan.`;

      // Debug info
      console.warn("❌ No valid URL found for product:", {
        name: product.name,
        url: product.url,
        urlType: typeof product.url
      });
    }

    pushMessage(detailsMessage, "bot");
  };

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <ChatHeader />
      <div
        className="max-w-4xl w-full mx-auto bg-white shadow-2xl rounded-3xl overflow-hidden flex flex-col"
        style={{ height: "95vh", margin: "2.5vh auto" }}
      >
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-6 py-3 flex items-center justify-between border-b bg-gradient-to-r from-[#B99A4F] to-[#1d375f] text-white relative z-10"
        >
          <div>
            <h2 className="text- font-semibold text-white">Medical Insurance Assistant</h2>
          <p className="text-white/90 text-sm mt-1">AI-powered insurance guidance</p>

          </div>
          <div>
            <span className="text-2xl"><RiRobot3Fill/></span>
          </div>
        </motion.div>

        {/* Messages Area */}
        <div className="flex-1 p-6 space-y-2 overflow-y-auto bg-gray-50 relative">
          <div className="absolute top-0 bottom-0 left-0 right-0 -z-0 hidden md:flex">
            <img src={mobChat} alt="" className="w-full h-full object-cover opacity-5"/>
          </div>
          {/* Mobile background (fixed like WhatsApp) */}
          <div className="fixed inset-0 -z-0 md:hidden">
            <img 
              src={mobChat} 
              alt="Chat Background" 
              className="w-full h-full object-cover opacity-50" 
            />
          </div>


          <AnimatePresence className="relative z-20">
            {messages.length === 0 && !showTyping && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-12 relative"
              >
                <div className="text-gray-500 text-lg mb-2">👋 Welcome!</div>
                <div className="text-gray-400">I'm here to help with your medical insurance needs</div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* {messages.map((m, index) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: index * 0.03 }}
              className={`flex relative ${m.from === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl shadow-lg ${
                  m.from === "user"
                    ? "bg-gradient-to-r from-gray-100 to-white text-black border border-[#fff] ml-auto"
                    : "bg-gradient-to-r from-[#B99A4F] to-[#1d375f] text-white border border-[#fff] mr-auto"
                }`}
              >
                <pre className="whitespace-pre-wrap text-sm font-medium">{m.text}</pre>
              </div>
            </motion.div>
          ))} */}

          {messages.map((m, index) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: index * 0.03 }}
              className={`flex relative ${m.from === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl shadow-lg ${m.from === "user"
                    ? "bg-gradient-to-r from-gray-100 to-white text-black border border-[#fff] ml-auto"
                    : "bg-gradient-to-r from-[#B99A4F] to-[#1d375f] text-white border border-[#fff] mr-auto"
                  }`}
              >
                {/* ✅ FIXED: Render URLs as clickable links */}
                <div className="whitespace-pre-wrap text-sm font-medium">
                  {m.text.split('\n').map((line, i) => {
                    // Check if line contains a URL
                    const urlMatch = line.match(/(https?:\/\/[^\s]+)/);
                    if (urlMatch) {
                      const url = urlMatch[1];
                      const beforeUrl = line.split(url)[0];
                      const afterUrl = line.split(url)[1];

                      return (
                        <div key={i}>
                          {beforeUrl}
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-300 underline hover:text-blue-200 transition-colors"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {url}
                          </a>
                          {afterUrl}
                        </div>
                      );
                    }
                    return <div key={i}>{line}</div>;
                  })}
                </div>
              </div>
            </motion.div>
          ))}

          <AnimatePresence>
            {fileProcessingLabel && (
              <motion.div
                key={fileProcessingLabel}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex relative justify-start"
              >
                <div className="max-w-xs lg:max-w-md px-4 py-3 rounded-2xl shadow-lg bg-gradient-to-r from-gray-700 to-[#1d375f] text-white border border-[#fff] mr-auto">
                  <div className="flex items-center space-x-3">
                    <TinySpinner size={10} />
                    <span className="whitespace-pre-wrap text-sm font-medium">
                      {fileProcessingLabel || "Processing..."}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {showTyping && <TypingIndicator />}

          {/* Quick Options */}
          {options && options.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-wrap gap-2 relative mt-4"
            >
              {options.map((opt) => (
                <motion.button
                  key={opt}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleOptionClick(opt)}
                  className="px-4 py-2 bg-white border border-blue-200 text-grey-700 rounded-full hover:bg-blue-50 cursor-pointer hover:border-blue-300 text-sm font-medium transition-all shadow-sm"
                >
                  {opt}
                </motion.button>
              ))}
            </motion.div>
          )}

          {products && products.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {products.map((p, i) => (
                <div
                  key={i}
                  onClick={() => handleProductClick(p)}
                  className="group relative overflow-hidden rounded-xl bg-gradient-to-br from-[#B99A4F] via-[#8B7355] to-[#1d375f] p-[1px] hover:scale-[1.02] transition-all duration-300 shadow-lg cursor-pointer"
                  style={{
                    animation: `slideIn 0.4s ease-out ${i * 0.1}s both`
                  }}
                >
                  {/* Shimmer effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />

                  {/* Card content */}
                  <div className="relative bg-[#f4f2f2] backdrop-blur rounded-xl p-4">
                    <div className="flex items-start justify-between gap-3">
                      {/* Icon */}
                      <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gradient-to-br from-[#B99A4F] to-[#1d375f] flex items-center justify-center text-white shadow-lg">
                        {getIcon(i)}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <h3 className="text-base font-bold text-[#1d375f] truncate mb-1">
                          {p.name}
                        </h3>
                        <div className="flex items-center gap-1.5 mb-2">
                          <Check className="w-3 h-3 text-[#B99A4F] flex-shrink-0" />
                          <span className="text-xs text-gray-600 truncate">{p.plan}</span>
                        </div>
                      </div>

                      {/* Price badge */}
                      <div className="flex-shrink-0 bg-gradient-to-r from-[#B99A4F] to-[#1d375f] px-3 py-1.5 rounded-lg">
                        <div className="text-sm font-bold text-white whitespace-nowrap">{p.price} AED</div>
                      </div>
                    </div>

                    {/* Click hint */}
                    <div className="mt-2 flex items-center justify-center">
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                        Click to view details
                      </span>
                    </div>

                    {/* Bottom accent line */}
                    <div className="mt-3 h-0.5 bg-gradient-to-r from-[#B99A4F] via-[#8B7355] to-[#1d375f] rounded-full opacity-50 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              ))}
            </div>
          )}


          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-white border-t border-gray-200 relative"
        >
          {/* Main Input Bar */}
          <div className="flex items-center space-x-3">
            {/* File Attachment Button */}
            <Tooltip
              label={
                currentStep === "awaiting_id_frontside" || currentStep === "q3" || currentStep === "start"
                  ? "Upload Emirates ID Front"
                  : currentStep === ""
                    ? "Upload Emirates ID Back"
                    : "Attach File"
              }
            >
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                className={`p-2 md:p-3 rounded-xl transition-all shadow-sm ${
                  currentStep === "awaiting_id_frontside" ||
                  // currentStep === "awaiting_id_backside" ||
                  currentStep === "q3" ||
                  currentStep === "start"
                    ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:from-emerald-600 hover:to-teal-700"
                    : "bg-gray-100 hover:bg-gray-200 text-gray-600"
                } ${isProcessing ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                <Paperclip className="w-5 h-5" />
              </motion.button>
            </Tooltip>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf"
              onChange={onFileChange}
              className="hidden"
            />

            {/* Message Input */}
            <div className="flex-1">
              <textarea
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type your message here..."
                className="w-full p-3 border border-gray-300 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all resize-none text-xs md:text-base"
                rows="1"
                style={{ minHeight: "48px", maxHeight: "110px" }}
              />
            </div>

            {/* Voice Recording Button */}
            <Tooltip label={isRecording ? "Stop Recording" : "Start Recording"}>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={isRecording ? stopRecording : startRecording}
                className={`p-2 md:p-3 rounded-xl transition-all shadow-sm ${
                  isRecording
                    ? "bg-red-500 hover:bg-red-600 text-white animate-pulse"
                    : "bg-gray-100 hover:bg-gray-200 text-gray-600"
                }`}
              >
                {isRecording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </motion.button>
            </Tooltip>

            {/* Send Button */}
            <Tooltip label="Send Message">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={handleSendMessage}
                disabled={!messageInput.trim()}
                className="p-2 md:p-3 bg-gradient-to-r from-[#B99A4F] to-[#1d375f] hover:from-blue-600 hover:to-purple-700 text-white rounded-xl transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-5 h-5" />
              </motion.button>
            </Tooltip>
          </div>

          {/* Recording/Transcription Status */}
          <AnimatePresence>
            {(isRecording || isTranscribing) && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mt-3 flex items-center justify-center space-x-2 text-sm text-gray-600"
              >
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY }}
                  className="w-2 h-2 bg-red-500 rounded-full"
                />
                <span>{isRecording ? "Recording audio..." : "Processing/Transcribing audio..."}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  )
}
