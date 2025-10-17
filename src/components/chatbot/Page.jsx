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
/*
  Fixed behavior summary:
   - Deduplicate identical consecutive bot/user messages (prevents repeated "Are you looking for medical insurance?")
   - Delay showing options until after the bot's typing-animation / question is shown
   - Replace the 3-line upload-progress messages with a single "slideshow" bubble that fades between "Uploading File" → "Reading..." → "Processing"
   - When the OCR returns missing fields, ask a direct Yes/No question like "Do you have any family sponsor?" and present Yes/No options instead of showing the "Some fields are missing..." message or the "Please provide:" input UI
*/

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
  const [sessionId, setSessionId] = useState(() => localStorage.getItem("insurance_session_id") || null)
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
      // hide previous quick options while fetching and showing typing
      setOptions([])

      const payload = { user_text, session_id: sessionId }
      const res = await fetch("/api/insurance-chat/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      // backend returns reply, options, session_id
      if (data.session_id) {
        localStorage.setItem("insurance_session_id", data.session_id)
        setSessionId(data.session_id)
      }

      // If backend provided a reply (bot text), show it with typing and delay the options until typing completes
      if (data.reply) {
        // send bot reply with typing animation
        pushMessage(data.reply, "bot")

        // delay setting options until after the typing animation (2000ms)
        setTimeout(() => {
          setOptions(data.options || [])
        }, 2000)
      } else {
        // if no reply text, set options immediately
        setOptions(data.options || [])
      }

      if (data.session_id) {
        // store session id locally (again, harmless)
        localStorage.setItem("insurance_session_id", data.session_id)
        setSessionId(data.session_id)
      }

      // set step (best-effort)
      if (data.step) setCurrentStep(data.step)
      else {
        // derive step changes from known replies
        if (
          data.reply &&
          data.reply.toLowerCase().includes("please upload the insured person's valid emirates id front")
        ) {
          setCurrentStep("awaiting_id_frontside")
        } else if (data.reply && data.reply.toLowerCase().includes("please upload the back side")) {
          setCurrentStep("awaiting_id_backside")
        }
      }
    } catch (err) {
      console.error("sendChatToBackend error", err)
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
  // Unified uploader for front/back
  // ---------- File upload handling ----------
  async function handleFileUpload(file, side = null) {
    if (!file || !sessionId) {
      pushMessage("Upload failed: missing file or session.", "bot")
      return
    }

    setIsProcessing(true)

    // Add a user message about the upload
    pushMessage(`Uploading Emirates ID...`, "user")

    // Show processing indicator (slideshow style)
    fileProgressTimeoutsRef.current.forEach((t) => clearTimeout(t))
    fileProgressTimeoutsRef.current = []

    setFileProcessingLabel("Uploading File")
    const t1 = setTimeout(() => setFileProcessingLabel("Reading..."), 1600)
    const t2 = setTimeout(() => setFileProcessingLabel("Processing..."), 3200)
    fileProgressTimeoutsRef.current.push(t1, t2)

    const form = new FormData()
    form.append("file", file)
    form.append("session_id", sessionId)

    // AbortController for real timeout
    const controller = new AbortController()
    const TIMEOUT_MS = 45000 // 45s abort timeout
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS)

    try {
      // Await response directly (no artificial 5s wait)
      const raw = await fetch("/api/emirates-id/", {
        method: "POST",
        body: form,
        signal: controller.signal,
      })

      if (!raw.ok) {
        const text = await raw.text().catch(() => "")
        pushMessage("Server failed to process file: " + (text || raw.statusText || raw.status), "bot")
        console.error("HTTP error while uploading file:", raw.status, text)
        return
      }

      const res = await raw.json()

      if (res.error) {
        pushMessage("Server failed to process file: " + res.error, "bot")
        console.error(res.error)
      } else {
        if (res.id) setRecordId(res.id)

        if (res.fields && Object.keys(res.fields).length > 0) {
          const displayFields = { ...res.fields }
          delete displayFields.sex
          delete displayFields.address

          const formattedData = formatEmiratesData(displayFields)
          pushMessage("✅ Upload Completed! Here's what I found:\n\n" + formattedData, "bot")
        }

        setEmiratesRecord((prev) => ({ ...(prev || {}), ...(res.fields || {}) }))

        if (res.needs_sponsor_name) {
          pushMessage("Do you have any family sponsor?", "bot")
          setTimeout(() => setOptions(["Yes", "No"]), 2000)
        } else if (res.missing_fields && res.missing_fields.length > 0) {
          setMissingFieldsQueue(res.missing_fields)
          setMissingFieldInputMode(false)

          const firstField = res.missing_fields[0]
          const pretty = firstField.replace(/_/g, " ")
          pushMessage(`Do you have any ${pretty}?`, "bot")
          setTimeout(() => setOptions(["Yes", "No"]), 2000)
        } else {
          setCurrentStep("complete")
          pushMessage("Emirates ID processed successfully. You can now chat with me freely.", "bot")
        }
      }
    } catch (err) {
      console.error("upload error", err)
      if (err.name === "AbortError") {
        pushMessage("File processing timed out. Please try again.", "bot")
      } else {
        pushMessage("File upload failed. Try again.", "bot")
      }
    } finally {
      clearTimeout(timeoutId)
      fileProgressTimeoutsRef.current.forEach((t) => clearTimeout(t))
      fileProgressTimeoutsRef.current = []
      setFileProcessingLabel("")
      setIsProcessing(false)
    }
  }


  const onFileChange = (e) => {
    const f = e.target.files?.[0]
    if (f) handleFileUpload(f)
    e.target.value = null
  }

  // Called when we must persist a missing field (one-by-one)
  const handleSaveMissingField = async (fieldName, value) => {
    if (!recordId) {
      pushMessage("Record id missing; cannot save field.", "bot")
      return
    }
    try {
      const payload = { id: recordId, field: fieldName, value }
      const res = await fetch("/api/emirates-id/update/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (data.ok) {
        // remove field from queue
        setMissingFieldsQueue((q) => q.filter((f) => f !== fieldName))
        setEmiratesRecord((r) => ({ ...(r || {}), [fieldName]: value }))
        pushMessage(data.message || `${fieldName} saved.`, "bot")

        // If more missing, continue asking automatically (kept as-is)
      } else {
        pushMessage("Save failed: " + (data.error || "unknown error"), "bot")
      }
    } catch (err) {
      console.error("save missing field", err)
      pushMessage("Save failed: network error", "bot")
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

  // Handle sending message
  const handleSendMessage = () => {
    if (!messageInput.trim()) return
    pushMessage(messageInput, "user")
    sendChatToBackend(messageInput)
    setMessageInput("")
  }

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


  // Render the missing-fields queue input (only if the flow requests direct text input)
  const renderMissingFieldInput = () => {
    if (!missingFieldInputMode) return null
    if (!missingFieldsQueue || missingFieldsQueue.length === 0) return null
    const nextField = missingFieldsQueue[0]
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200 shadow-sm mt-4"
      >
        <div className="text-sm font-medium mb-3 text-amber-800">
          Please provide: <span className="font-semibold">{nextField}</span>
        </div>
        <input
          value={currentMissingValue}
          onChange={(e) => setCurrentMissingValue(e.target.value)}
          placeholder={`Enter ${nextField}`}
          className="w-full rounded-lg p-3 border border-amber-200 focus:border-amber-400 focus:ring-2 focus:ring-amber-200 transition-all"
        />
        <div className="mt-3 flex space-x-2">
          <Button
            variant="primary"
            onClick={() => {
              if (!currentMissingValue.trim()) return pushMessage("Please enter a value.", "bot")
              handleSaveMissingField(nextField, currentMissingValue.trim())
              setCurrentMissingValue("")
            }}
          >
            Save
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              // skip field
              setMissingFieldsQueue((q) => q.slice(1))
              setCurrentMissingValue("")
              pushMessage(`${nextField} skipped.`, "user")
            }}
          >
            Skip
          </Button>
        </div>
      </motion.div>
    )
  }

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

          {messages.map((m, index) => (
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
          ))}

          {/* File upload single-slideshow progress bubble (fades between labels) */}
          {/* <AnimatePresence>
            {fileProcessingLabel && (
              <motion.div
                key={fileProcessingLabel}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex relative justify-start"
              >
                <div className="max-w-xs lg:max-w-md px-4 py-3 rounded-2xl shadow-lg bg-gradient-to-r from-gray-700 to-[#1d375f] text-white border border-[#fff] mr-auto">
                  <span className="whitespace-pre-wrap text-sm font-medium">{fileProcessingLabel}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence> */}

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

          {/* Missing Fields Input (only shown when explicit text entry mode is enabled) */}
          {renderMissingFieldInput()}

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
                  : currentStep === "awaiting_id_backside"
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
                  currentStep === "awaiting_id_backside" ||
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
