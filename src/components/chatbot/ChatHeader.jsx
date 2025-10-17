"use client"

// ChatHeader.jsx
import { useEffect, useState } from "react"
import { RiMenu5Line, RiCloseLine, RiUser3Line, RiChatNewLine, RiHistoryLine } from "react-icons/ri"

/**
 * ChatHeader
 * - shows menu icon + avatar with smooth animations
 * - opens sidebar with chat history (if authenticated)
 * - if not authenticated, opens a small OTP modal (send/verify)
 * - Enhanced with modern UI/UX and smooth animations
 *
 * Integration notes:
 * - This component writes the chosen session id into localStorage under "insurance_session_id"
 * - After selecting a session (or after successful OTP verify), the component reloads the page
 *   so your existing Page.jsx logic (which reads localStorage on mount) picks up the session.
 */

export default function ChatHeader() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [chatHistory, setChatHistory] = useState([])
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  // OTP modal state
  const [showOtpModal, setShowOtpModal] = useState(false)
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [otpSent, setOtpSent] = useState(false)
  const [authError, setAuthError] = useState("")

  // Quick check on mount: try to fetch chat-history (GET). If returns 401 -> unauthenticated.
  useEffect(() => {
    ;(async function checkAuth() {
      try {
        const res = await fetch("/api/auth/chat-history/", {
          method: "GET",
          credentials: "same-origin",
        })
        if (res.status === 200) {
          const data = await res.json()
          setIsAuthenticated(true)
          setChatHistory(Array.isArray(data.chat_sessions) ? data.chat_sessions : [])
        } else {
          setIsAuthenticated(false)
        }
      } catch (err) {
        console.warn("chat-history check failed", err)
        setIsAuthenticated(false)
      }
    })()
  }, [])

  // Fetch history on demand (when opening sidebar and authenticated)
  const loadHistory = async () => {
    if (!isAuthenticated) return
    setHistoryLoading(true)
    try {
      const res = await fetch("/api/auth/chat-history/", {
        method: "GET",
        credentials: "same-origin",
      })
      if (res.ok) {
        const data = await res.json()
        setChatHistory(Array.isArray(data.chat_sessions) ? data.chat_sessions : [])
      } else if (res.status === 401) {
        setIsAuthenticated(false)
      }
    } catch (err) {
      console.error("Failed to load chat history", err)
    } finally {
      setHistoryLoading(false)
    }
  }

  // Menu button clicked
  const handleMenuClick = () => {
    if (!isAuthenticated) {
      // Show OTP modal if not logged in
      setShowOtpModal(true)
    } else {
      setSidebarOpen((s) => {
        const next = !s
        if (next) {
          loadHistory()
        }
        return next
      })
    }
  }

  // Choose a chat session from sidebar
  const handleChooseSession = (s) => {
    // backend may return session_id under different keys; be defensive
    const sid = s.session_id || s.sessionId || s.id || s.uuid || s.session || s._id || s.meta_session_id
    if (!sid) {
      // If server returned incomplete data, fallback to reloading (user can start new chat)
      window.location.reload()
      return
    }
    localStorage.setItem("insurance_session_id", String(sid))
    // reload page so Page.jsx picks up the new sessionId and loads the chat
    window.location.reload()
  }

  // Start a fresh chat (clear session)
  const handleNewChat = () => {
    localStorage.removeItem("insurance_session_id")
    window.location.reload()
  }

  // OTP flows (calls your existing endpoints)
  const handleSendOtp = async () => {
    setAuthError("")
    if (!email) return setAuthError("Please enter an email.")
    try {
      const res = await fetch("/api/auth/send-otp/", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
      const data = await res.json()
      if (res.ok && !data.error) {
        setOtpSent(true)
      } else {
        setAuthError(data.error || "Failed to send OTP.")
      }
    } catch (err) {
      console.error(err)
      setAuthError("Network error while sending OTP.")
    }
  }

  const handleVerifyOtp = async () => {
    setAuthError("")
    if (!email || !otp) return setAuthError("Email and OTP are required.")
    try {
      const res = await fetch("/api/auth/verify-otp/", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp_code: otp }),
      })
      const data = await res.json()
      if (res.ok && !data.error) {
        // If backend gives session_id, save it so Page.jsx can pick it up
        if (data.session_id) localStorage.setItem("insurance_session_id", data.session_id)
        // mark authenticated locally, close modal and reload page so Page.jsx reinitializes
        setIsAuthenticated(true)
        setShowOtpModal(false)
        // reload to ensure page-level components (Page.jsx) pick up the auth/session state
        window.location.reload()
      } else {
        setAuthError(data.error || "OTP verification failed.")
      }
    } catch (err) {
      console.error(err)
      setAuthError("Network error while verifying OTP.")
    }
  }

  return (
    <>
      <header className="fixed flex justify-between items-center z-10 top-0 left-0 right-0 w-full py-4 px-3 lg:px-10">
        <div>
          <button
            onClick={handleMenuClick}
            className={`
              group relative text-2xl p-3 rounded-xl 
              bg-gray-50 hover:bg-gray-100 active:bg-gray-200
              border border-gray-200 hover:border-gray-300
              transition-all duration-200 ease-out
              hover:scale-105 active:scale-95 cursor-pointer
              hover:shadow-md active:shadow-sm
              ${sidebarOpen ? "bg-blue-50 border-blue-200 text-blue-600" : "text-gray-700"}
            `}
            aria-label="Open menu"
          >
            <RiMenu5Line className="transition-transform duration-200 group-hover:rotate-12" />
            <div className="absolute inset-0 rounded-xl bg-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
          </button>
        </div>

        <div className="group relative">
          <div className="w-[44px] h-[44px] rounded-full bg-gradient-to-r from-[#B99A4F] to-[#1d375f] flex items-center justify-center text-white shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-110 cursor-pointer border-2 border-white">
            <RiUser3Line className="text-xl" />
            <div
              className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${isAuthenticated ? "bg-green-500" : "bg-gray-400"} transition-colors duration-200`}
            />
          </div>
          <div className="absolute top-full right-0 mt-2 px-3 py-1 bg-gray-900 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap">
            {isAuthenticated ? "Authenticated" : "Not logged in"}
          </div>
        </div>
      </header>

      <div
        className={`
        fixed inset-0 z-40 transition-all duration-300 ease-out
        ${sidebarOpen ? "visible opacity-100" : "invisible opacity-0"}
      `}
      >
        <div
          className={`
            absolute inset-0 bg-black/40 backdrop-blur-sm
            transition-all duration-300 ease-out
            ${sidebarOpen ? "opacity-100" : "opacity-0"}
          `}
          onClick={() => setSidebarOpen(false)}
        />

        <aside
          className={`
          absolute right-0 top-0 h-full w-80 max-w-[90vw] 
          bg-white shadow-2xl overflow-hidden
          transform transition-all duration-300 ease-out
          ${sidebarOpen ? "translate-x-0" : "translate-x-full"}
        `}
        >
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <RiHistoryLine className="text-xl text-blue-600" />
                <h3 className="font-semibold text-lg text-gray-900">Chat History</h3>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-2 rounded-lg cursor-pointer hover:bg-white/60 active:bg-white/80 transition-all duration-150 hover:scale-110 active:scale-95 text-gray-600 hover:text-gray-800"
              >
                <RiCloseLine className="text-xl" />
              </button>
            </div>

            <button
              onClick={handleNewChat}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#B99A4F] to-[#1d375f]   text-white text-sm font-medium transition-all duration-200 hover:scale-[1.02] cursor-pointer active:scale-[0.98] hover:shadow-lg flex items-center justify-center gap-2"
            >
              <RiChatNewLine className="text-lg" />
              Start New Chat
            </button>
          </div>

          <div className="p-4 h-full overflow-auto pb-48">
            {historyLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                <span className="ml-3 text-sm text-gray-500">Loading chats...</span>
              </div>
            ) : chatHistory.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <RiHistoryLine className="text-4xl mx-auto mb-2 opacity-50" />
                <div className="text-sm">No previous chats found.</div>
              </div>
            ) : (
              <ul className="space-y-3">
                {chatHistory.map((s, idx) => {
                  // Display label: created_at and optionally emirates_id or step
                  const createdAt = s.created_at || s.created || s.timestamp || ""
                  const label =
                    (s.emirates_id ? `ID: ${s.emirates_id} • ` : "") +
                    (s.step ? `${s.step}` : "") +
                    (createdAt ? ` • ${new Date(createdAt).toLocaleString()}` : "")
                  return (
                    <li key={idx}>
                      <button
                        onClick={() => handleChooseSession(s)}
                        className="w-full text-left p-4 rounded-xl border border-gray-200 hover:border-blue-300 hover:bg-blue-50/50 active:bg-blue-100/50 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] hover:shadow-md group"
                      >
                        <div className="text-sm font-medium truncate text-gray-900 group-hover:text-blue-700 transition-colors duration-200">
                          {label || `Chat #${idx + 1}`}
                        </div>
                        <div className="text-xs text-gray-500 mt-1 group-hover:text-blue-600 transition-colors duration-200">
                          Click to continue this conversation
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>

      <div
        className={`
        fixed inset-0 z-50 flex items-center justify-center p-4
        transition-all duration-300 ease-out
        ${showOtpModal ? "visible opacity-100" : "invisible opacity-0"}
      `}
      >
        <div
          className={`
            fixed inset-0 bg-black/50 backdrop-blur-sm
            transition-all duration-300 ease-out
            ${showOtpModal ? "opacity-100" : "opacity-0"}
          `}
          onClick={() => setShowOtpModal(false)}
        />
        <div
          className={`
          bg-white rounded-2xl p-8 z-50 w-full max-w-md shadow-2xl border border-gray-200
          transform transition-all duration-300 ease-out
          ${showOtpModal ? "scale-100 translate-y-0" : "scale-95 translate-y-4"}
        `}
        >
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <RiUser3Line className="text-2xl text-blue-600" />
            </div>
            <h4 className="font-semibold text-xl text-gray-900 mb-2">Welcome Back</h4>
            <p className="text-gray-600 text-sm">Sign in with your email to access your chat history</p>
          </div>

          {authError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{authError}</div>
          )}

          {!otpSent ? (
            <>
              <label className="text-sm font-medium text-gray-700 block mb-2">Email Address</label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-xl mb-4 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                placeholder="you@example.com"
                type="email"
              />
              <div className="flex gap-3">
                <button
                  onClick={handleSendOtp}
                  className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-medium transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                >
                  Send OTP
                </button>
                <button
                  onClick={() => setShowOtpModal(false)}
                  className="py-3 px-6 rounded-xl border border-gray-300 hover:bg-gray-50 active:bg-gray-100 text-gray-700 font-medium transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                >
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <>
              <label className="text-sm font-medium text-gray-700 block mb-2">Enter Verification Code</label>
              <input
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-xl mb-4 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200 text-center text-lg tracking-widest"
                placeholder="123456"
                maxLength={6}
              />
              <div className="flex gap-3">
                <button
                  onClick={handleVerifyOtp}
                  className="flex-1 py-3 rounded-xl bg-green-600 hover:bg-green-700 active:bg-green-800 text-white font-medium transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                >
                  Verify Code
                </button>
                <button
                  onClick={() => {
                    // allow re-sending
                    setOtpSent(false)
                    setOtp("")
                  }}
                  className="py-3 px-6 rounded-xl border border-gray-300 hover:bg-gray-50 active:bg-gray-100 text-gray-700 font-medium transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                >
                  Back
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}
