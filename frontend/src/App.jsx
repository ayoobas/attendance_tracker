import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  LayoutDashboard,
  UserPlus,
  LogIn,
  LogOut,
  History,
  User,
  Mail,
  Building2,
  Calendar,
  Clock,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Loader2,
  Printer,
  Download,
  Search,
  Award
} from 'lucide-react'

const API_BASE = 'http://localhost:8000/api'

function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState(null)

  // Registration Form
  const [regForm, setRegForm] = useState({ fullname: '', email: '', department: '' })
  const [lastRegEmployee, setLastRegEmployee] = useState(null)

  // Clock In Form
  const [clockInId, setClockInId] = useState('')
  const [clockInSuccess, setClockInSuccess] = useState(null)

  // Clock Out Form
  const [clockOutForm, setClockOutForm] = useState({ employeeId: '', workDescription: '' })
  const [clockOutSuccess, setClockOutSuccess] = useState(null)

  // Filter & Search for History
  const [historySearch, setHistorySearch] = useState('')

  // Show Toast Message helper
  const showToast = (text, type = 'success') => {
    setToast({ text, type })
    setTimeout(() => {
      setToast(null)
    }, 4000)
  }

  // Load Attendance History
  const loadHistory = async () => {
    try {
      const response = await axios.get(`${API_BASE}/attendance/history/`)
      setHistory(response.data)
    } catch (error) {
      console.error("Error fetching history:", error)
    }
  }

  // Reload history on mount and when active tab changes to history or dashboard
  useEffect(() => {
    loadHistory()
  }, [activeTab])

  // Handle Registration Submit
  const handleRegisterSubmit = async (e) => {
    e.preventDefault()
    if (!regForm.fullname || !regForm.email || !regForm.department) {
      showToast('All fields are required.', 'error')
      return
    }
    setLoading(true)
    try {
      const response = await axios.post(`${API_BASE}/employees/register/`, regForm)
      setLastRegEmployee(response.data)
      setRegForm({ fullname: '', email: '', department: '' })
      showToast('Employee registered successfully!')
    } catch (error) {
      const msg = error.response?.data?.error || 'Registration failed.'
      showToast(msg, 'error')
    } finally {
      setLoading(false)
    }
  }

  // Handle Clock In Submit
  const handleClockInSubmit = async (e) => {
    e.preventDefault()
    if (!clockInId) {
      showToast('Employee ID is required.', 'error')
      return
    }
    setLoading(true)
    try {
      const response = await axios.post(`${API_BASE}/attendance/clock-in/`, {
        employee_id: clockInId
      })
      setClockInSuccess(response.data)
      showToast('Successfully clocked in!')
      setClockInId('')
    } catch (error) {
      const msg = error.response?.data?.error || 'Clock in failed.'
      showToast(msg, 'error')
    } finally {
      setLoading(false)
    }
  }

  // Handle Clock Out Submit
  const handleClockOutSubmit = async (e) => {
    e.preventDefault()
    if (!clockOutForm.employeeId) {
      showToast('Employee ID is required.', 'error')
      return
    }
    setLoading(true)
    try {
      const response = await axios.post(`${API_BASE}/attendance/clock-out/`, {
        employee_id: clockOutForm.employeeId,
        work_description: clockOutForm.workDescription
      })
      setClockOutSuccess(response.data)
      showToast('Successfully clocked out!')
      setClockOutForm({ employeeId: '', workDescription: '' })
    } catch (error) {
      const msg = error.response?.data?.error || 'Clock out failed.'
      showToast(msg, 'error')
    } finally {
      setLoading(false)
    }
  }

  // Trigger browser print for QR Code
  const printQRCode = () => {
    const win = window.open('', '_blank')
    win.document.write(`
      <html>
        <head>
          <title>Print QR Code - ${lastRegEmployee?.employee_id}</title>
          <style>
            body { font-family: sans-serif; text-align: center; padding: 40px; }
            .card { border: 2px solid #bae6fd; border-radius: 12px; display: inline-block; padding: 30px; background: #f0f9ff; }
            img { width: 250px; height: 250px; }
            h2 { color: #0369a1; margin-bottom: 5px; }
            h3 { color: #0c4a6e; margin-top: 5px; font-weight: normal; }
          </style>
        </head>
        <body>
          <div class="card">
            <h2>${lastRegEmployee?.fullname}</h2>
            <h3>ID: ${lastRegEmployee?.employee_id}</h3>
            <p>Department: ${lastRegEmployee?.department}</p>
            <img src="data:image/png;base64,${lastRegEmployee?.qr_code}" alt="QR Code" />
            <p>Scan to Clock In/Out</p>
          </div>
          <script>window.onload = function() { window.print(); window.close(); }</script>
        </body>
      </html>
    `)
    win.document.close()
  }

  // Download QR Code image
  const downloadQRCode = () => {
    const link = document.createElement('a')
    link.href = `data:image/png;base64,${lastRegEmployee?.qr_code}`
    link.download = `QR_${lastRegEmployee?.employee_id}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Filtered history list
  const filteredHistory = history.filter(log => {
    const search = historySearch.toLowerCase()
    return (
      log.employee_id.toLowerCase().includes(search) ||
      log.employee_fullname.toLowerCase().includes(search) ||
      log.employee_department.toLowerCase().includes(search) ||
      (log.work_description && log.work_description.toLowerCase().includes(search))
    )
  })

  // Group stats calculations
  const totalEmployees = new Set(history.map(item => item.employee_id)).size
  const todayStr = new Date().toISOString().split('T')[0]
  const todayClockins = history.filter(item => item.date === todayStr).length
  const totalWorkingHours = history
    .filter(item => item.working_hours !== null)
    .reduce((sum, item) => sum + parseFloat(item.working_hours), 0)
    .toFixed(1)

  return (
    <div className="flex min-h-screen text-slate-800">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-xl transition-all duration-300 border animate-bounce ${
          toast.type === 'success' 
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          ) : (
            <XCircle className="w-5 h-5 text-rose-600" />
          )}
          <span className="font-medium text-sm">{toast.text}</span>
        </div>
      )}

      {/* Sidebar Navigation */}
      <aside className="w-64 glass border-r border-sky-100 flex flex-col justify-between py-8 px-6">
        <div>
          {/* Brand Header */}
          <div className="flex items-center gap-3 mb-10 px-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-400 to-blue-500 flex items-center justify-center text-white shadow-md shadow-sky-200">
              <Clock className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-800 bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent leading-none">
                Attendly
              </h1>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                Digital Attendance
              </span>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="space-y-1">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'register', label: 'Register Employee', icon: UserPlus },
              { id: 'clock-in', label: 'Clock In', icon: LogIn },
              { id: 'clock-out', label: 'Clock Out', icon: LogOut },
              { id: 'history', label: 'Attendance History', icon: History }
            ].map(item => {
              const Icon = item.icon
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id)
                    // Reset success screens when navigation occurs
                    if (item.id !== 'register') setLastRegEmployee(null)
                    if (item.id !== 'clock-in') setClockInId('')
                    if (item.id !== 'clock-out') setClockOutSuccess(null)
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    active
                      ? 'bg-sky-500 text-white shadow-lg shadow-sky-200/50'
                      : 'text-slate-500 hover:bg-sky-50/60 hover:text-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Footer info */}
        <div className="px-2 text-xs text-slate-400">
          <p className="font-semibold text-slate-500">Local DB Status</p>
          <div className="flex items-center gap-1.5 mt-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-ping"></span>
            <span>Online & Connected</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-10 overflow-y-auto max-w-5xl mx-auto">
        
        {/* TAB 1: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <header>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-800">
                Dashboard Overview
              </h2>
              <p className="text-slate-500 mt-1 text-sm">
                Real-time tracking analytics and overview statistics.
              </p>
            </header>

            {/* Metric Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { label: "Active Staff Today", value: totalEmployees, desc: "Employees logged in history", icon: User, color: "from-sky-400 to-sky-500" },
                { label: "Today's Clock Ins", value: todayClockins, desc: "Successful attendance entries today", icon: LogIn, color: "from-blue-400 to-blue-500" },
                { label: "Logged Work Hours", value: `${totalWorkingHours}h`, desc: "Accumulated time on shift", icon: Clock, color: "from-indigo-400 to-indigo-500" }
              ].map((stat, idx) => {
                const Icon = stat.icon
                return (
                  <div key={idx} className="glass rounded-2xl p-6 shadow-sm shadow-sky-100 flex items-center justify-between shadow-hover">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        {stat.label}
                      </span>
                      <h3 className="text-3xl font-bold mt-1 text-slate-800">{stat.value}</h3>
                      <p className="text-xs text-slate-400 mt-1">{stat.desc}</p>
                    </div>
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-tr ${stat.color} flex items-center justify-center text-white shadow-md`}>
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Quick Actions & Recent Log Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-10">
              <div className="glass rounded-2xl p-6 shadow-sm shadow-sky-100 flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-800 mb-2">Welcome to Attendly</h3>
                  <p className="text-slate-500 text-sm leading-relaxed">
                    Use this tool to track employee work hours, register staff, auto-generate QR codes, and log clock-in/out records. Get started by registering an employee or searching history logs.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-6">
                  <button
                    onClick={() => setActiveTab('register')}
                    className="flex items-center justify-center gap-2 bg-gradient-to-r from-sky-400 to-sky-500 text-white rounded-xl py-3 px-4 font-semibold text-xs hover:shadow-lg hover:shadow-sky-100 transition-all"
                  >
                    Register Employee <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setActiveTab('history')}
                    className="flex items-center justify-center gap-2 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-xl py-3 px-4 font-semibold text-xs transition-all"
                  >
                    View Logs
                  </button>
                </div>
              </div>

              {/* Today's Activity Summary */}
              <div className="glass rounded-2xl p-6 shadow-sm shadow-sky-100">
                <h3 className="text-lg font-bold text-slate-800 mb-4">Today's Quick Attendance</h3>
                {history.filter(log => log.date === todayStr).length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-40 text-slate-400">
                    <Clock className="w-10 h-10 text-slate-300 stroke-1 mb-2" />
                    <span className="text-xs">No logs recorded today yet.</span>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                    {history
                      .filter(log => log.date === todayStr)
                      .slice(0, 4)
                      .map((log, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-white/60 rounded-xl text-xs border border-sky-50/50">
                          <div>
                            <p className="font-semibold text-slate-700">{log.employee_fullname}</p>
                            <p className="text-slate-400 font-medium">{log.employee_id} • {log.employee_department}</p>
                          </div>
                          <div className="text-right">
                            <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold scale-90 inline-block">
                              IN: {new Date(log.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {log.clock_out && (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold scale-90 inline-block ml-1">
                                OUT: {new Date(log.clock_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: REGISTER EMPLOYEE */}
        {activeTab === 'register' && (
          <div className="space-y-8">
            <header>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-800">
                Register New Employee
              </h2>
              <p className="text-slate-500 mt-1 text-sm">
                Add details below. The system automatically creates a unique employee ID and generates a QR card.
              </p>
            </header>

            {!lastRegEmployee ? (
              <div className="glass rounded-2xl p-8 shadow-sm shadow-sky-100 max-w-xl">
                <form onSubmit={handleRegisterSubmit} className="space-y-6">
                  {/* Fullname field */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Full Name
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                        <User className="w-4 h-4" />
                      </span>
                      <input
                        type="text"
                        placeholder="John Doe"
                        value={regForm.fullname}
                        onChange={(e) => setRegForm({ ...regForm, fullname: e.target.value })}
                        className="w-full bg-white/70 border border-sky-100 rounded-xl py-3.5 pl-11 pr-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition-all shadow-sm shadow-sky-50"
                      />
                    </div>
                  </div>

                  {/* Email field */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Email Address
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                        <Mail className="w-4 h-4" />
                      </span>
                      <input
                        type="email"
                        placeholder="john.doe@example.com"
                        value={regForm.email}
                        onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                        className="w-full bg-white/70 border border-sky-100 rounded-xl py-3.5 pl-11 pr-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition-all shadow-sm shadow-sky-50"
                      />
                    </div>
                  </div>

                  {/* Department field */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Department
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                        <Building2 className="w-4 h-4" />
                      </span>
                      <input
                        type="text"
                        placeholder="Engineering, Design, Operations..."
                        value={regForm.department}
                        onChange={(e) => setRegForm({ ...regForm, department: e.target.value })}
                        className="w-full bg-white/70 border border-sky-100 rounded-xl py-3.5 pl-11 pr-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition-all shadow-sm shadow-sky-50"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-sky-400 to-sky-500 text-white rounded-xl py-3.5 font-bold hover:shadow-lg hover:shadow-sky-100 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <span>Complete Registration</span>
                    )}
                  </button>
                </form>
              </div>
            ) : (
              /* Success Panel + QR Card print section */
              <div className="glass rounded-2xl p-8 shadow-sm shadow-sky-100 max-w-xl text-center flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 mb-4">
                  <CheckCircle2 className="w-6 h-6 animate-bounce" />
                </div>
                <h3 className="text-xl font-bold text-slate-800">Registration Complete!</h3>
                <p className="text-sm text-slate-400 mt-1">
                  Employee profile successfully saved.
                </p>

                {/* Simulated ID Card */}
                <div className="my-8 p-6 bg-gradient-to-b from-sky-50 to-white border border-sky-100 rounded-2xl w-full max-w-sm shadow-md text-left relative overflow-hidden">
                  <div className="absolute top-0 right-0 bg-sky-200/50 text-sky-800 px-3 py-1 text-[10px] font-bold rounded-bl-xl uppercase tracking-wider">
                    Staff Pass
                  </div>
                  <h4 className="text-lg font-bold text-slate-800">{lastRegEmployee.fullname}</h4>
                  <p className="text-xs font-semibold text-sky-600 tracking-wide">{lastRegEmployee.employee_id}</p>
                  
                  <div className="flex gap-4 mt-6 items-center">
                    <img
                      src={`data:image/png;base64,${lastRegEmployee.qr_code}`}
                      alt="QR Code"
                      className="w-28 h-28 border border-sky-100 p-1 bg-white rounded-lg shadow-sm"
                    />
                    <div className="space-y-1 text-xs">
                      <p className="text-slate-400 uppercase tracking-wider font-bold text-[8px]">
                        Department
                      </p>
                      <p className="font-semibold text-slate-700">{lastRegEmployee.department}</p>
                      <p className="text-slate-400 uppercase tracking-wider font-bold text-[8px] mt-2">
                        Contact
                      </p>
                      <p className="font-medium text-slate-500 break-all">{lastRegEmployee.email}</p>
                    </div>
                  </div>
                </div>

                {/* Print/Download Buttons */}
                <div className="flex gap-4 w-full justify-center">
                  <button
                    onClick={printQRCode}
                    className="flex items-center gap-2 border border-sky-200 bg-white/70 hover:bg-sky-50 text-sky-700 py-3 px-5 rounded-xl text-sm font-semibold shadow-sm transition-all"
                  >
                    <Printer className="w-4 h-4" /> Print Pass
                  </button>
                  <button
                    onClick={downloadQRCode}
                    className="flex items-center gap-2 border border-sky-200 bg-white/70 hover:bg-sky-50 text-sky-700 py-3 px-5 rounded-xl text-sm font-semibold shadow-sm transition-all"
                  >
                    <Download className="w-4 h-4" /> Download QR
                  </button>
                </div>

                <button
                  onClick={() => setLastRegEmployee(null)}
                  className="mt-6 text-sm text-sky-600 hover:text-sky-800 font-bold"
                >
                  Register Another Employee
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CLOCK IN */}
        {activeTab === 'clock-in' && (
          <div className="space-y-8">
            <header>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-800">
                Employee Clock In
              </h2>
              <p className="text-slate-500 mt-1 text-sm">
                Enter your Employee ID or scan your generated QR pass to log clock in.
              </p>
            </header>

            {!clockInSuccess ? (
              <div className="glass rounded-2xl p-8 shadow-sm shadow-sky-100 max-w-xl">
                <form onSubmit={handleClockInSubmit} className="space-y-6">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Employee ID
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                        <Award className="w-4 h-4" />
                      </span>
                      <input
                        type="text"
                        placeholder="EMP-1001"
                        value={clockInId}
                        onChange={(e) => setClockInId(e.target.value)}
                        className="w-full bg-white/70 border border-sky-100 rounded-xl py-3.5 pl-11 pr-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition-all shadow-sm shadow-sky-50"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-sky-400 to-sky-500 text-white rounded-xl py-3.5 font-bold hover:shadow-lg hover:shadow-sky-100 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <span>Confirm Clock In</span>
                    )}
                  </button>
                </form>
              </div>
            ) : (
              <div className="glass rounded-2xl p-8 shadow-sm shadow-sky-100 max-w-xl text-center flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 mb-4">
                  <CheckCircle2 className="w-6 h-6 animate-bounce" />
                </div>
                <h3 className="text-xl font-bold text-slate-800">Clocked In Successfully!</h3>
                
                <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-4 my-6 text-left w-full text-sm space-y-2">
                  <p className="text-slate-600 font-medium">
                    <span className="font-bold text-slate-700">Employee:</span> {clockInSuccess.employee_fullname}
                  </p>
                  <p className="text-slate-600 font-medium">
                    <span className="font-bold text-slate-700">ID:</span> {clockInSuccess.employee_id}
                  </p>
                  <p className="text-slate-600 font-medium">
                    <span className="font-bold text-slate-700">Date:</span> {clockInSuccess.date}
                  </p>
                  <p className="text-slate-600 font-medium">
                    <span className="font-bold text-slate-700">Clock In Time:</span> {new Date(clockInSuccess.clock_in).toLocaleTimeString()}
                  </p>
                </div>

                <button
                  onClick={() => setClockInSuccess(null)}
                  className="bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-xl py-2 px-5 font-semibold text-xs transition-all"
                >
                  Clock In Another Employee
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: CLOCK OUT */}
        {activeTab === 'clock-out' && (
          <div className="space-y-8">
            <header>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-800">
                Employee Clock Out
              </h2>
              <p className="text-slate-500 mt-1 text-sm">
                Enter your Employee ID, add a description of your work done today, and log your clock out.
              </p>
            </header>

            {!clockOutSuccess ? (
              <div className="glass rounded-2xl p-8 shadow-sm shadow-sky-100 max-w-xl">
                <form onSubmit={handleClockOutSubmit} className="space-y-6">
                  {/* Employee ID */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Employee ID
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                        <Award className="w-4 h-4" />
                      </span>
                      <input
                        type="text"
                        placeholder="EMP-1001"
                        value={clockOutForm.employeeId}
                        onChange={(e) => setClockOutForm({ ...clockOutForm, employeeId: e.target.value })}
                        className="w-full bg-white/70 border border-sky-100 rounded-xl py-3.5 pl-11 pr-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition-all shadow-sm shadow-sky-50"
                      />
                    </div>
                  </div>

                  {/* Work description */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Daily Work Summary
                    </label>
                    <textarea
                      rows="4"
                      placeholder="What tasks or projects did you complete today?"
                      value={clockOutForm.workDescription}
                      onChange={(e) => setClockOutForm({ ...clockOutForm, workDescription: e.target.value })}
                      className="w-full bg-white/70 border border-sky-100 rounded-xl py-3 px-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition-all shadow-sm shadow-sky-50"
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-sky-400 to-sky-500 text-white rounded-xl py-3.5 font-bold hover:shadow-lg hover:shadow-sky-100 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <span>Confirm Clock Out</span>
                    )}
                  </button>
                </form>
              </div>
            ) : (
              <div className="glass rounded-2xl p-8 shadow-sm shadow-sky-100 max-w-xl text-center flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 mb-4">
                  <CheckCircle2 className="w-6 h-6 animate-bounce" />
                </div>
                <h3 className="text-xl font-bold text-slate-800">Clocked Out Successfully!</h3>
                
                <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-4 my-6 text-left w-full text-sm space-y-2">
                  <p className="text-slate-600 font-medium">
                    <span className="font-bold text-slate-700">Employee:</span> {clockOutSuccess.employee_fullname}
                  </p>
                  <p className="text-slate-600 font-medium">
                    <span className="font-bold text-slate-700">ID:</span> {clockOutSuccess.employee_id}
                  </p>
                  <p className="text-slate-600 font-medium">
                    <span className="font-bold text-slate-700">Shift Length:</span> {clockOutSuccess.working_hours} hours
                  </p>
                  <p className="text-slate-600 font-medium">
                    <span className="font-bold text-slate-700">Clock Out:</span> {new Date(clockOutSuccess.clock_out).toLocaleTimeString()}
                  </p>
                  <p className="text-slate-600 font-medium">
                    <span className="font-bold text-slate-700">Tasks logged:</span> {clockOutSuccess.work_description || 'None provided'}
                  </p>
                </div>

                <button
                  onClick={() => setClockOutSuccess(null)}
                  className="bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-xl py-2 px-5 font-semibold text-xs transition-all"
                >
                  Clock Out Another Employee
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: HISTORY */}
        {activeTab === 'history' && (
          <div className="space-y-8">
            <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h2 className="text-3xl font-extrabold tracking-tight text-slate-800">
                  Attendance Logs
                </h2>
                <p className="text-slate-500 mt-1 text-sm">
                  Historical overview of all clock-in and clock-out activities.
                </p>
              </div>

              {/* Search Bar */}
              <div className="relative w-full md:w-80">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="Search logs by staff name or ID..."
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  className="w-full bg-white/70 border border-sky-100 rounded-xl py-2.5 pl-10 pr-4 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition-all shadow-sm"
                />
              </div>
            </header>

            {/* Logs Table */}
            <div className="glass rounded-2xl shadow-sm border border-sky-50/50 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="bg-sky-100/60 text-slate-600 font-bold uppercase tracking-wider border-b border-sky-100">
                    <tr>
                      <th className="py-4 px-6">Date</th>
                      <th className="py-4 px-6">ID & Employee</th>
                      <th className="py-4 px-6">Department</th>
                      <th className="py-4 px-6">Clock In</th>
                      <th className="py-4 px-6">Clock Out</th>
                      <th className="py-4 px-6">Duration</th>
                      <th className="py-4 px-6">Tasks Logged</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-50/50">
                    {filteredHistory.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="py-12 text-center text-slate-400">
                          <History className="w-10 h-10 mx-auto text-slate-300 stroke-1 mb-2" />
                          No logs match the criteria or history is empty.
                        </td>
                      </tr>
                    ) : (
                      filteredHistory.map((log) => (
                        <tr key={log.id} className="hover:bg-sky-50/20 transition-all font-medium text-slate-700">
                          <td className="py-4 px-6 whitespace-nowrap">
                            <span className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-sky-400" />
                              {log.date}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <div>
                              <p className="font-bold text-slate-800">{log.employee_fullname}</p>
                              <p className="text-slate-400 text-[10px] uppercase font-bold">{log.employee_id}</p>
                            </div>
                          </td>
                          <td className="py-4 px-6 text-slate-500">{log.employee_department}</td>
                          <td className="py-4 px-6 whitespace-nowrap text-emerald-600 font-bold">
                            {new Date(log.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </td>
                          <td className="py-4 px-6 whitespace-nowrap text-slate-500">
                            {log.clock_out ? (
                              new Date(log.clock_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 text-[9px] font-bold tracking-wider uppercase animate-pulse">
                                Active Shift
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-6 font-bold text-slate-800">
                            {log.working_hours !== null ? `${log.working_hours} hrs` : '—'}
                          </td>
                          <td className="py-4 px-6 text-slate-500 max-w-xs truncate" title={log.work_description}>
                            {log.work_description || <span className="text-slate-300 italic">No summary logged</span>}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  )
}

export default App
