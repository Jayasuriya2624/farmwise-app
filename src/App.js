import { useState, useEffect, useRef } from "react";

// ─── GLOBAL CSS ───────────────────────────────────────────────────────────────
const GLOBAL_CSS = `
  @keyframes bellRing {
    0%   { transform: rotate(0deg); }
    10%  { transform: rotate(20deg); }
    20%  { transform: rotate(-18deg); }
    30%  { transform: rotate(16deg); }
    40%  { transform: rotate(-14deg); }
    50%  { transform: rotate(12deg); }
    60%  { transform: rotate(-10deg); }
    70%  { transform: rotate(8deg); }
    80%  { transform: rotate(-4deg); }
    90%  { transform: rotate(2deg); }
    100% { transform: rotate(0deg); }
  }
  @keyframes pulseDot {
    0%, 100% { transform: scale(1); opacity: 1; }
    50%       { transform: scale(1.7); opacity: 0.5; }
  }
  @keyframes fadeInDown {
    from { opacity: 0; transform: translateX(-50%) translateY(-14px); }
    to   { opacity: 1; transform: translateX(-50%) translateY(0); }
  }
  @keyframes fadeInUp {
    from { opacity: 0; transform: translateY(18px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes shimmer {
    0%   { background-position: -400px 0; }
    100% { background-position: 400px 0; }
  }
  .bell-ringing {
    animation: bellRing 0.9s ease-in-out;
    transform-origin: top center;
    display: inline-block;
  }
  .pulse-dot { animation: pulseDot 1.3s ease-in-out infinite; }
  .card-in   { animation: fadeInUp 0.3s ease both; }
  .shimmer-box {
    background: linear-gradient(90deg, #e0e0e0 25%, #f0f0f0 50%, #e0e0e0 75%);
    background-size: 400px 100%;
    animation: shimmer 1.4s infinite linear;
    border-radius: 10px;
  }
`;

// ─── REAL WEATHER HOOK (Open-Meteo — free, no API key) ───────────────────────
function useWeather() {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState("Locating...");

  useEffect(() => {
    const DEFAULT_LAT = 12.6918, DEFAULT_LON = 79.9674;

    const fetchWeather = async (lat, lon, locName) => {
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation_probability,weathercode,windspeed_10m&timezone=auto`;
        const res = await fetch(url);
        const data = await res.json();
        const c = data.current;
        const getInfo = (code) => {
          if (code === 0) return { icon: "☀️", desc: "Clear Sky" };
          if (code <= 2) return { icon: "⛅", desc: "Partly Cloudy" };
          if (code === 3) return { icon: "☁️", desc: "Overcast" };
          if (code <= 49) return { icon: "🌫️", desc: "Foggy" };
          if (code <= 59) return { icon: "🌦️", desc: "Drizzle" };
          if (code <= 69) return { icon: "🌧️", desc: "Rain" };
          if (code <= 79) return { icon: "❄️", desc: "Snow" };
          if (code <= 84) return { icon: "🌦️", desc: "Rain Showers" };
          if (code <= 99) return { icon: "⛈️", desc: "Thunderstorm" };
          return { icon: "🌡️", desc: "Unknown" };
        };
        const info = getInfo(c.weathercode);
        setWeather({
          temp: Math.round(c.temperature_2m),
          humidity: c.relative_humidity_2m,
          rainChance: c.precipitation_probability,
          windspeed: Math.round(c.windspeed_10m),
          icon: info.icon,
          desc: info.desc,
        });
        setLocation(locName);
      } catch {
        setWeather({ temp: 28, humidity: 72, rainChance: 20, windspeed: 12, icon: "⛅", desc: "Partly Cloudy" });
        setLocation(locName);
      } finally {
        setLoading(false);
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude: lat, longitude: lon } = pos.coords;
          try {
            const geo = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`);
            const gd = await geo.json();
            const city = gd.address?.city || gd.address?.town || gd.address?.village || "Your Location";
            const state = gd.address?.state || "";
            fetchWeather(lat, lon, city + (state ? `, ${state}` : ""));
          } catch {
            fetchWeather(lat, lon, "Your Location");
          }
        },
        () => fetchWeather(DEFAULT_LAT, DEFAULT_LON, "Chengalpattu, TN")
      );
    } else {
      fetchWeather(DEFAULT_LAT, DEFAULT_LON, "Chengalpattu, TN");
    }
  }, []);

  return { weather, loading, location };
}

// ─── DATA ─────────────────────────────────────────────────────────────────────
const CROP_CATEGORIES = [
  { id: 1, name: "Food Grains",      icon: "🌾", color: "#4CAF50" },
  { id: 2, name: "Pulses",           icon: "🫘", color: "#8BC34A" },
  { id: 3, name: "Oil Seeds",        icon: "🌻", color: "#FFC107" },
  { id: 4, name: "Cash Crops",       icon: "💰", color: "#FF9800" },
  { id: 5, name: "Plantation Crops", icon: "🌴", color: "#009688" },
  { id: 6, name: "Fruits",           icon: "🍋", color: "#E91E63" },
  { id: 7, name: "Spices",           icon: "🌶️", color: "#F44336" },
];

const CROPS_BY_CATEGORY = {
  1: [
    { id:"rice",     name:"Rice",     season:"Kharif",    states:"WB, AP, Punjab",        days:120,  water:"High",      icon:"🌾" },
    { id:"wheat",    name:"Wheat",    season:"Rabi",      states:"Punjab, Haryana, UP",   days:120,  water:"Medium",    icon:"🌿" },
    { id:"maize",    name:"Maize",    season:"Kharif",    states:"Karnataka, MP, Bihar",  days:100,  water:"Medium",    icon:"🌽" },
  ],
  2: [
    { id:"chickpea", name:"Chickpea", season:"Rabi",      states:"MP, Rajasthan, UP",     days:110,  water:"Low",       icon:"🫘" },
    { id:"toor",     name:"Toor Dal", season:"Kharif",    states:"MH, Gujarat, AP",       days:180,  water:"Low",       icon:"🟡" },
  ],
  3: [
    { id:"groundnut",name:"Groundnut",season:"Kharif",    states:"Gujarat, AP, TN",       days:110,  water:"Medium",    icon:"🥜" },
    { id:"mustard",  name:"Mustard",  season:"Rabi",      states:"Rajasthan, UP, MP",     days:120,  water:"Low",       icon:"🌼" },
  ],
  4: [
    { id:"cotton",   name:"Cotton",   season:"Kharif",    states:"Gujarat, MH, AP",       days:180,  water:"Medium",    icon:"☁️" },
    { id:"sugarcane",name:"Sugarcane",season:"Annual",    states:"UP, MH, Karnataka",     days:420,  water:"Very High", icon:"🎋" },
  ],
  5: [
    { id:"banana",   name:"Banana",   season:"Annual",    states:"TN, AP, Gujarat",       days:365,  water:"High",      icon:"🍌" },
    { id:"coffee",   name:"Coffee",   season:"Perennial", states:"Karnataka, Kerala, TN", days:1095, water:"Medium",    icon:"☕" },
    { id:"tea",      name:"Tea",      season:"Perennial", states:"Assam, WB, Kerala",     days:1095, water:"High",      icon:"🍵" },
  ],
  6: [
    { id:"mango",    name:"Mango",    season:"Summer",    states:"UP, AP, MH",            days:1460, water:"Low",       icon:"🥭" },
  ],
  7: [
    { id:"pepper",   name:"Pepper",   season:"Perennial", states:"Kerala, Karnataka",     days:1095, water:"High",      icon:"🌶️" },
    { id:"cardamom", name:"Cardamom", season:"Perennial", states:"Kerala, Karnataka",     days:900,  water:"High",      icon:"🫚" },
  ],
};

const generateDailyPlan = (totalDays, landArea) => {
  const td = totalDays > 365 ? 365 : totalDays;
  const stageDuration = Math.floor(td / 8);
  const stages = ["Land Preparation","Sowing / Planting","Early Growth","Vegetative Stage","Flowering Stage","Fruiting / Grain Fill","Maturation","Harvest Ready"];
  const tasks  = [
    "Plow and level the field. Add organic compost.",
    "Sow seeds at proper spacing. Apply basal fertilizer.",
    "First irrigation. Monitor germination.",
    "Apply nitrogen fertilizer. Check for pests.",
    "Weed removal. Maintain irrigation schedule.",
    "Apply potassium fertilizer. Monitor flower health.",
    "Reduce irrigation. Watch for grain maturity signs.",
    "Stop irrigation 7 days before harvest. Prepare tools.",
  ];
  return Array.from({ length: td }, (_, i) => {
    const day = i + 1;
    const si = Math.min(Math.floor((day - 1) / stageDuration), 7);
    const irrigation = day % 3 === 0 || day % 7 === 0;
    return {
      day, stage: stages[si], task: tasks[si],
      irrigation, fertilizer: [10,30,60,90].includes(day),
      weeding: [20,45,70].includes(day),
      waterAmount: irrigation ? (landArea * 1.5).toFixed(1) : 0,
    };
  });
};

const INIT_NOTIFICATIONS = [
  { id:1, icon:"💧", title:"Irrigate Rice Field",       msg:"Today irrigate Rice: 7,500 L total",          time:"8:00 AM",    read:false },
  { id:2, icon:"🌿", title:"Weed Removal Required",     msg:"Day 35: Weed removal required for better yield", time:"Yesterday",  read:false },
  { id:3, icon:"🌸", title:"Flowering Stage Started",   msg:"Your Rice crop has entered flowering stage!",  time:"2 days ago", read:true },
  { id:4, icon:"🌾", title:"Harvest Approaching",       msg:"Harvest in 10 days — prepare equipment",       time:"3 days ago", read:true },
  { id:5, icon:"🌧️", title:"Rain Alert",                msg:"Heavy rain expected tomorrow. Delay irrigation.", time:"4 days ago", read:true },
];

const SAMPLE_CROPS = [
  { id:1, name:"Rice",      icon:"🌾", category:"Food Grains", daysCompleted:42, totalDays:120, stage:"Flowering", todayTask:"Apply potassium fertilizer",  landArea:5000, plantingDate:"2025-01-18", todayDone:false },
  { id:2, name:"Groundnut", icon:"🥜", category:"Oil Seeds",   daysCompleted:25, totalDays:110, stage:"Growing",   todayTask:"Irrigate field — 1.5 L/sq.ft", landArea:3000, plantingDate:"2025-02-05", todayDone:false },
];

// ─── WEATHER BAR ──────────────────────────────────────────────────────────────
const WeatherBar = ({ compact, weather, loading, location }) => {
  if (loading) return (
    <div className="shimmer-box" style={{ height: compact ? 46 : 70, marginBottom: compact ? 0 : 12 }} />
  );
  return (
    <div style={{
      background: "linear-gradient(135deg,#1a6b3a 0%,#2d9e5f 100%)",
      borderRadius: compact ? 12 : 16,
      padding: compact ? "10px 14px" : "14px 18px",
      display: "flex", justifyContent: "space-between", alignItems: "center",
      color: "white", marginBottom: compact ? 0 : 12,
    }}>
      <div style={{ display:"flex", alignItems:"center", gap:6 }}>
        <span style={{ fontSize: compact ? 20 : 28 }}>{weather?.icon || "⛅"}</span>
        <div>
          <div style={{ fontSize: compact ? 18 : 24, fontWeight:700 }}>{weather?.temp ?? "--"}°C</div>
          {!compact && <div style={{ fontSize:11, opacity:0.85 }}>{weather?.desc || "Loading..."}</div>}
        </div>
      </div>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontSize:14 }}>💧 {weather?.humidity ?? "--"}%</div>
        <div style={{ fontSize:10, opacity:0.8 }}>Humidity</div>
      </div>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontSize:14 }}>🌧️ {weather?.rainChance ?? "--"}%</div>
        <div style={{ fontSize:10, opacity:0.8 }}>Rain</div>
      </div>
      {!compact && (
        <div style={{ textAlign:"right", fontSize:11, opacity:0.8 }}>
          📍 {location || "Locating..."}<br/>Live Weather
        </div>
      )}
    </div>
  );
};

// ─── NOTIFICATION BELL (animated) ────────────────────────────────────────────
const NotifBell = ({ hasUnread, onClick }) => {
  const bellRef = useRef(null);
  const intervalRef = useRef(null);

  const ring = () => {
    const el = bellRef.current;
    if (!el) return;
    el.classList.remove("bell-ringing");
    void el.offsetWidth; // force reflow to restart animation
    el.classList.add("bell-ringing");
  };

  // Ring once on mount if unread
  useEffect(() => {
    if (hasUnread) setTimeout(ring, 500);
}, [hasUnread]);

  // Ring every 7s while there are unread notifications
  useEffect(() => {
    clearInterval(intervalRef.current);
    if (hasUnread) {
      intervalRef.current = setInterval(ring, 7000);
    }
    return () => clearInterval(intervalRef.current);
  }, [hasUnread]);

  // Ring when new unread arrives
  const prevUnread = useRef(hasUnread);
  useEffect(() => {
    if (hasUnread && !prevUnread.current) ring();
    prevUnread.current = hasUnread;
  }, [hasUnread]);

  return (
    <button onClick={onClick} style={{
      background:"rgba(255,255,255,0.2)", border:"none", borderRadius:12,
      padding:"8px 12px", cursor:"pointer", position:"relative",
      display:"flex", alignItems:"center", justifyContent:"center", minWidth:44,
    }}>
      <span ref={bellRef} style={{ fontSize:22, display:"inline-block" }}>🔔</span>
      {hasUnread && (
        <span className="pulse-dot" style={{
          position:"absolute", top:5, right:5,
          width:9, height:9, background:"#FF5722",
          borderRadius:"50%", border:"2px solid rgba(255,255,255,0.9)",
          display:"block",
        }}/>
      )}
    </button>
  );
};

// ─── DELETE MODAL ─────────────────────────────────────────────────────────────
const DeleteModal = ({ crop, onConfirm, onCancel }) => (
  <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.55)", zIndex:999, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
    <div className="card-in" style={{ background:"white", borderRadius:24, padding:28, width:"100%", maxWidth:320, textAlign:"center", boxShadow:"0 20px 60px rgba(0,0,0,0.3)" }}>
      <div style={{ fontSize:48, marginBottom:10 }}>🗑️</div>
      <div style={{ fontSize:18, fontWeight:800, color:"#1a3a2a", marginBottom:6 }}>Delete Crop?</div>
      <div style={{ fontSize:14, color:"#666", marginBottom:24 }}>Remove <strong>{crop.icon} {crop.name}</strong> from active crops? This cannot be undone.</div>
      <div style={{ display:"flex", gap:10 }}>
        <button onClick={onCancel} style={{ flex:1, padding:12, background:"#f0f0f0", border:"none", borderRadius:14, fontSize:14, fontWeight:600, color:"#555", cursor:"pointer" }}>Cancel</button>
        <button onClick={onConfirm} style={{ flex:1, padding:12, background:"linear-gradient(135deg,#e74c3c,#c0392b)", border:"none", borderRadius:14, fontSize:14, fontWeight:700, color:"white", cursor:"pointer" }}>Delete</button>
      </div>
    </div>
  </div>
);

// ─── TOAST ────────────────────────────────────────────────────────────────────
const Toast = ({ msg }) => (
  <div style={{
    position:"fixed", top:60, left:"50%", transform:"translateX(-50%)",
    background:"linear-gradient(135deg,#2d9e5f,#1a6b3a)", color:"white",
    borderRadius:50, padding:"10px 22px", fontSize:13, fontWeight:700,
    boxShadow:"0 6px 20px rgba(45,158,95,0.5)", zIndex:998, whiteSpace:"nowrap",
    animation:"fadeInDown 0.3s ease",
  }}>{msg}</div>
);

// ─── CROP CARD ────────────────────────────────────────────────────────────────
const CropCard = ({ crop, onView, onDelete, onTaskDone }) => {
  const pct = Math.round((crop.daysCompleted / crop.totalDays) * 100);
  const stageColors = { Growing:"#4CAF50", Flowering:"#E91E63", Harvest:"#FF9800", Planting:"#2196F3", Maturation:"#9C27B0" };
  const col = stageColors[crop.stage] || "#4CAF50";
  const isDone = crop.todayDone, isFinished = crop.daysCompleted >= crop.totalDays;

  return (
    <div className="card-in" style={{ background:"white", borderRadius:16, padding:"14px 16px", boxShadow:"0 2px 12px rgba(0,0,0,0.08)", marginBottom:14, borderLeft:`4px solid ${col}` }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <span style={{ fontSize:22 }}>{crop.icon}</span>
          <div>
            <div style={{ fontWeight:700, fontSize:16, color:"#1a3a2a" }}>{crop.name}</div>
            <div style={{ fontSize:11, color:"#666" }}>{crop.category}</div>
          </div>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:6 }}>
          <div style={{ background:col+"22", color:col, borderRadius:20, padding:"3px 10px", fontSize:11, fontWeight:600 }}>{crop.stage}</div>
          <button onClick={()=>onDelete(crop)} style={{ background:"#fff0f0", border:"1.5px solid #ffcdd2", borderRadius:10, width:30, height:30, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", fontSize:14 }}>🗑️</button>
        </div>
      </div>
      <div style={{ background:isDone?"#e8f5e9":"#f8faf8", borderRadius:10, padding:"8px 10px", fontSize:12, color:isDone?"#2d9e5f":"#444", marginBottom:8, border:isDone?"1.5px solid #a5d6a7":"1.5px solid #eee", display:"flex", alignItems:"center", gap:6 }}>
        {isDone?"✅":"📋"} <span style={{ fontWeight:600 }}>{isDone?"Done:":"Today:"}</span> {crop.todayTask}
      </div>
      <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, color:"#888", marginBottom:6 }}>
        <span>Day {crop.daysCompleted} of {crop.totalDays}</span>
        <span>{pct}% complete</span>
      </div>
      <div style={{ background:"#f0f0f0", borderRadius:10, height:7, overflow:"hidden", marginBottom:10 }}>
        <div style={{ width:`${pct}%`, height:"100%", background:`linear-gradient(90deg,${col},${col}99)`, borderRadius:10, transition:"width 0.6s ease" }}/>
      </div>
      <div style={{ display:"flex", gap:8 }}>
        <button onClick={()=>!isDone&&!isFinished&&onTaskDone(crop.id)} disabled={isDone||isFinished} style={{ flex:1, padding:"9px 8px", background:isDone?"#e8f5e9":isFinished?"#f0f0f0":"linear-gradient(135deg,#43a047,#2d9e5f)", color:isDone?"#2d9e5f":isFinished?"#aaa":"white", border:isDone?"1.5px solid #a5d6a7":"none", borderRadius:12, fontSize:12, fontWeight:700, cursor:isDone||isFinished?"default":"pointer" }}>
          {isFinished?"🏆 Harvested":isDone?"✅ Task Done":"☑️ Mark Done"}
        </button>
        <button onClick={()=>onView(crop)} style={{ flex:1, background:"linear-gradient(135deg,#2d9e5f,#1a6b3a)", color:"white", border:"none", borderRadius:12, padding:"9px 8px", fontSize:12, fontWeight:600, cursor:"pointer" }}>View Details →</button>
      </div>
    </div>
  );
};

// ─── SCREENS ──────────────────────────────────────────────────────────────────

const LoginScreen = ({ onLogin, onRegister }) => {
  const [uid,setUid]=useState(""); const [pw,setPw]=useState("");
  return (
    <div style={{ minHeight:"100%", background:"linear-gradient(160deg,#0d4a26 0%,#1a7a45 50%,#2da55e 100%)", display:"flex", flexDirection:"column", justifyContent:"center", padding:28 }}>
      <div style={{ textAlign:"center", marginBottom:32 }}>
        <div style={{ fontSize:60, marginBottom:8 }}>🌱</div>
        <div style={{ color:"white", fontSize:30, fontWeight:800, letterSpacing:-1 }}>FarmWise</div>
        <div style={{ color:"rgba(255,255,255,0.75)", fontSize:14 }}>Your Digital Farming Assistant</div>
      </div>
      <div style={{ background:"white", borderRadius:24, padding:28, boxShadow:"0 20px 60px rgba(0,0,0,0.3)" }}>
        <div style={{ fontSize:20, fontWeight:700, color:"#1a3a2a", marginBottom:20 }}>Welcome Back 👋</div>
        {[["USER ID","text",uid,setUid,"Enter your User ID"],["PASSWORD","password",pw,setPw,"Enter Password"]].map(([label,type,val,setter,ph])=>(
          <div key={label}>
            <label style={{ fontSize:12, color:"#666", fontWeight:600 }}>{label}</label>
            <input type={type} value={val} onChange={e=>setter(e.target.value)} placeholder={ph}
              style={{ display:"block", width:"100%", padding:"12px 14px", border:"1.5px solid #ddd", borderRadius:12, fontSize:15, marginTop:4, marginBottom:14, boxSizing:"border-box", outline:"none" }}/>
          </div>
        ))}
        <button onClick={()=>onLogin(uid||"Farmer")} style={{ width:"100%", padding:14, background:"linear-gradient(135deg,#2d9e5f,#1a6b3a)", color:"white", border:"none", borderRadius:14, fontSize:16, fontWeight:700, cursor:"pointer", marginBottom:12 }}>🔑 Login</button>
        <button onClick={onRegister} style={{ width:"100%", padding:14, background:"transparent", color:"#2d9e5f", border:"2px solid #2d9e5f", borderRadius:14, fontSize:16, fontWeight:700, cursor:"pointer" }}>+ Create Account</button>
      </div>
    </div>
  );
};

const RegisterScreen = ({ onBack, onSuccess }) => {
  const [uid,setUid]=useState(""); const [pw,setPw]=useState(""); const [cpw,setCpw]=useState("");
  return (
    <div style={{ minHeight:"100%", background:"linear-gradient(160deg,#0d4a26 0%,#1a7a45 50%,#2da55e 100%)", display:"flex", flexDirection:"column", justifyContent:"center", padding:28 }}>
      <div style={{ textAlign:"center", marginBottom:28 }}><div style={{ fontSize:50 }}>🌱</div><div style={{ color:"white", fontSize:26, fontWeight:800 }}>Create Account</div></div>
      <div style={{ background:"white", borderRadius:24, padding:28 }}>
        {[["USER ID",uid,setUid,"Choose a User ID","text"],["PASSWORD",pw,setPw,"Create Password","password"],["CONFIRM PASSWORD",cpw,setCpw,"Re-enter Password","password"]].map(([label,val,setter,ph,type])=>(
          <div key={label}>
            <label style={{ fontSize:12, color:"#666", fontWeight:600 }}>{label}</label>
            <input type={type} value={val} onChange={e=>setter(e.target.value)} placeholder={ph}
              style={{ display:"block", width:"100%", padding:"12px 14px", border:"1.5px solid #ddd", borderRadius:12, fontSize:15, marginTop:4, marginBottom:14, boxSizing:"border-box", outline:"none" }}/>
          </div>
        ))}
        <button onClick={()=>onSuccess(uid||"NewFarmer")} style={{ width:"100%", padding:14, background:"linear-gradient(135deg,#2d9e5f,#1a6b3a)", color:"white", border:"none", borderRadius:14, fontSize:16, fontWeight:700, cursor:"pointer", marginBottom:12 }}>✅ Create Account</button>
        <button onClick={onBack} style={{ width:"100%", padding:12, background:"transparent", color:"#888", border:"none", fontSize:14, cursor:"pointer" }}>← Back to Login</button>
      </div>
    </div>
  );
};

const HomeScreen = ({ user, crops, onViewCrop, onAddCrop, onNotif, onDeleteCrop, onTaskDone, hasUnread, weather, weatherLoading, weatherLocation }) => {
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [toast, setToast] = useState(null);
  const hour = new Date().getHours();
  const greet = hour<12?"Good Morning":hour<17?"Good Afternoon":"Good Evening";

  const handleTaskDone = (cropId) => {
    const crop = crops.find(c=>c.id===cropId);
    onTaskDone(cropId);
    setToast(`✅ Day task done for ${crop?.name}!`);
    setTimeout(()=>setToast(null),2500);
  };

  return (
    <div style={{ padding:"0 0 80px 0", background:"#f4f8f5", minHeight:"100%" }}>
      {confirmDelete && <DeleteModal crop={confirmDelete} onConfirm={()=>{onDeleteCrop(confirmDelete.id);setConfirmDelete(null);}} onCancel={()=>setConfirmDelete(null)}/>}
      {toast && <Toast msg={toast}/>}
      <div style={{ background:"linear-gradient(135deg,#0d4a26,#2d9e5f)", padding:"24px 20px 20px", borderBottomLeftRadius:28, borderBottomRightRadius:28 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16 }}>
          <div>
            <div style={{ color:"rgba(255,255,255,0.75)", fontSize:13 }}>{greet},</div>
            <div style={{ color:"white", fontSize:22, fontWeight:800 }}>{user} 👨‍🌾</div>
          </div>
          <NotifBell hasUnread={hasUnread} onClick={onNotif}/>
        </div>
        <WeatherBar weather={weather} loading={weatherLoading} location={weatherLocation}/>
      </div>
      <div style={{ padding:"20px 16px 0" }}>
        {crops.length > 0 ? (
          <>
            <div style={{ fontSize:15, fontWeight:700, color:"#1a3a2a", marginBottom:12 }}>🌿 Active Crops ({crops.length})</div>
            {crops.map(c => <CropCard key={c.id} crop={c} onView={onViewCrop} onDelete={setConfirmDelete} onTaskDone={handleTaskDone}/>)}
          </>
        ) : (
          <div style={{ textAlign:"center", padding:"40px 20px", color:"#888" }}>
            <div style={{ fontSize:60, marginBottom:12 }}>🌱</div>
            <div style={{ fontSize:16, fontWeight:600, color:"#444" }}>No crops planted yet</div>
            <div style={{ fontSize:13 }}>Tap ➕ to start your first crop</div>
          </div>
        )}
      </div>
      <button onClick={onAddCrop} style={{ position:"fixed", bottom:80, right:20, width:58, height:58, borderRadius:"50%", background:"linear-gradient(135deg,#2d9e5f,#1a6b3a)", color:"white", fontSize:28, border:"none", boxShadow:"0 4px 20px rgba(45,158,95,0.5)", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>＋</button>
    </div>
  );
};

const CategoriesScreen = ({ onBack, onSelectCategory }) => (
  <div style={{ background:"#f4f8f5", minHeight:"100%" }}>
    <div style={{ background:"linear-gradient(135deg,#0d4a26,#2d9e5f)", padding:"20px 20px 24px", display:"flex", alignItems:"center", gap:12 }}>
      <button onClick={onBack} style={{ background:"rgba(255,255,255,0.2)", border:"none", borderRadius:10, padding:"8px 12px", color:"white", fontSize:16, cursor:"pointer" }}>←</button>
      <div style={{ color:"white", fontSize:20, fontWeight:700 }}>Select Crop Category</div>
    </div>
    <div style={{ padding:16 }}>
      <div style={{ fontSize:13, color:"#666", marginBottom:14 }}>Choose a category to see available crops</div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        {CROP_CATEGORIES.map(cat => (
          <button key={cat.id} onClick={()=>onSelectCategory(cat)} style={{ background:"white", border:"none", borderRadius:16, padding:"20px 14px", cursor:"pointer", textAlign:"center", boxShadow:"0 2px 10px rgba(0,0,0,0.07)", borderTop:`4px solid ${cat.color}` }}>
            <div style={{ fontSize:34, marginBottom:8 }}>{cat.icon}</div>
            <div style={{ fontSize:13, fontWeight:700, color:"#1a3a2a" }}>{cat.name}</div>
          </button>
        ))}
      </div>
    </div>
  </div>
);

const SubCropScreen = ({ category, onBack, onSelectCrop }) => {
  const crops = CROPS_BY_CATEGORY[category.id] || [];
  return (
    <div style={{ background:"#f4f8f5", minHeight:"100%" }}>
      <div style={{ background:"linear-gradient(135deg,#0d4a26,#2d9e5f)", padding:"20px 20px 24px", display:"flex", alignItems:"center", gap:12 }}>
        <button onClick={onBack} style={{ background:"rgba(255,255,255,0.2)", border:"none", borderRadius:10, padding:"8px 12px", color:"white", fontSize:16, cursor:"pointer" }}>←</button>
        <div><div style={{ color:"rgba(255,255,255,0.75)", fontSize:12 }}>{category.icon} {category.name}</div><div style={{ color:"white", fontSize:18, fontWeight:700 }}>Available Crops</div></div>
      </div>
      <div style={{ padding:16 }}>
        {crops.map(crop => (
          <div key={crop.id} className="card-in" style={{ background:"white", borderRadius:16, padding:16, marginBottom:12, boxShadow:"0 2px 10px rgba(0,0,0,0.07)" }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
              <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                <span style={{ fontSize:28 }}>{crop.icon}</span>
                <div>
                  <div style={{ fontWeight:700, fontSize:16, color:"#1a3a2a" }}>{crop.name}</div>
                  <div style={{ fontSize:11, color:"#888" }}>📅 {crop.season} · ⏱ {crop.days>=365?`${Math.round(crop.days/365)}yr`:crop.days+" days"}</div>
                </div>
              </div>
              <div style={{ background:"#e8f5e9", color:"#2d9e5f", borderRadius:10, padding:"4px 10px", fontSize:11, fontWeight:600, height:"fit-content" }}>💧 {crop.water}</div>
            </div>
            <div style={{ fontSize:12, color:"#666", marginBottom:10 }}>📍 {crop.states}</div>
            <button onClick={()=>onSelectCrop(crop)} style={{ width:"100%", padding:10, background:"linear-gradient(135deg,#2d9e5f,#1a6b3a)", color:"white", border:"none", borderRadius:12, fontSize:13, fontWeight:600, cursor:"pointer" }}>More Details →</button>
          </div>
        ))}
      </div>
    </div>
  );
};

const CropDetailScreen = ({ crop, onBack, onStartPlanting }) => {
  const stages = ["Land Preparation → Sow seeds at proper spacing","Germination → Water daily, ensure 2cm depth","Vegetative Growth → Apply nitrogen fertilizer","Flowering → Reduce irrigation slightly","Fruit/Grain Fill → Apply potassium fertilizer","Maturation → Reduce water intake","Harvest → Cut at ground level, dry in sun"];
  return (
    <div style={{ background:"#f4f8f5", minHeight:"100%", paddingBottom:80 }}>
      <div style={{ background:"linear-gradient(135deg,#0d4a26,#2d9e5f)", padding:"20px 20px 30px", display:"flex", alignItems:"center", gap:12 }}>
        <button onClick={onBack} style={{ background:"rgba(255,255,255,0.2)", border:"none", borderRadius:10, padding:"8px 12px", color:"white", fontSize:16, cursor:"pointer" }}>←</button>
        <div style={{ color:"white" }}><div style={{ fontSize:22, fontWeight:800 }}>{crop.icon} {crop.name}</div><div style={{ fontSize:12, opacity:0.8 }}>Full Crop Profile</div></div>
      </div>
      <div style={{ padding:16 }}>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:16 }}>
          {[["📅 Season",crop.season],["⏱ Duration",crop.days>=365?`${Math.round(crop.days/365)} years`:`${crop.days} days`],["💧 Water",crop.water],["📍 Best States",crop.states]].map(([k,v])=>(
            <div key={k} style={{ background:"white", borderRadius:14, padding:14, boxShadow:"0 1px 8px rgba(0,0,0,0.06)" }}>
              <div style={{ fontSize:11, color:"#888" }}>{k}</div>
              <div style={{ fontSize:13, fontWeight:700, color:"#1a3a2a" }}>{v}</div>
            </div>
          ))}
        </div>
        <div style={{ background:"white", borderRadius:16, padding:16, marginBottom:12 }}>
          <div style={{ fontWeight:700, color:"#1a3a2a", marginBottom:12 }}>🌱 Crop Lifecycle Stages</div>
          {stages.map((s,i)=>(
            <div key={i} style={{ display:"flex", gap:10, marginBottom:10, alignItems:"flex-start" }}>
              <div style={{ width:24, height:24, background:"linear-gradient(135deg,#2d9e5f,#1a6b3a)", borderRadius:"50%", color:"white", fontSize:11, fontWeight:700, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>{i+1}</div>
              <div style={{ fontSize:13, color:"#444", lineHeight:1.4 }}>{s}</div>
            </div>
          ))}
        </div>
      </div>
      <button onClick={()=>onStartPlanting(crop)} style={{ position:"fixed", bottom:20, left:16, right:16, padding:16, background:"linear-gradient(135deg,#2d9e5f,#1a6b3a)", color:"white", border:"none", borderRadius:16, fontSize:16, fontWeight:700, cursor:"pointer", boxShadow:"0 6px 20px rgba(45,158,95,0.4)" }}>🌱 Start Planting This Crop</button>
    </div>
  );
};

const StartPlantingScreen = ({ crop, onBack, onConfirm }) => {
  const [area,setArea]=useState(""); const [date,setDate]=useState(new Date().toISOString().slice(0,10)); const [gps,setGps]=useState(false);
  return (
    <div style={{ background:"#f4f8f5", minHeight:"100%", paddingBottom:80 }}>
      <div style={{ background:"linear-gradient(135deg,#0d4a26,#2d9e5f)", padding:"20px 20px 24px", display:"flex", alignItems:"center", gap:12 }}>
        <button onClick={onBack} style={{ background:"rgba(255,255,255,0.2)", border:"none", borderRadius:10, padding:"8px 12px", color:"white", fontSize:16, cursor:"pointer" }}>←</button>
        <div style={{ color:"white", fontSize:18, fontWeight:700 }}>🌱 Setup: {crop.name}</div>
      </div>
      <div style={{ padding:16 }}>
        <div style={{ background:"white", borderRadius:16, padding:18, marginBottom:14, boxShadow:"0 1px 8px rgba(0,0,0,0.07)" }}>
          <label style={{ fontSize:13, color:"#666", fontWeight:600 }}>📐 LAND AREA (Square Feet)</label>
          <input type="number" value={area} onChange={e=>setArea(e.target.value)} placeholder="e.g. 5000"
            style={{ display:"block", width:"100%", padding:"12px 14px", border:"1.5px solid #ddd", borderRadius:12, fontSize:16, marginTop:8, boxSizing:"border-box", outline:"none" }}/>
          {area && <div style={{ fontSize:12, color:"#2d9e5f", marginTop:6 }}>💧 Est. water/day: {(parseFloat(area)*1.5).toFixed(0)} L</div>}
        </div>
        <div style={{ background:"white", borderRadius:16, padding:18, marginBottom:14, boxShadow:"0 1px 8px rgba(0,0,0,0.07)" }}>
          <label style={{ fontSize:13, color:"#666", fontWeight:600 }}>📅 PLANTING DATE</label>
          <input type="date" value={date} onChange={e=>setDate(e.target.value)}
            style={{ display:"block", width:"100%", padding:"12px 14px", border:"1.5px solid #ddd", borderRadius:12, fontSize:16, marginTop:8, boxSizing:"border-box", outline:"none" }}/>
        </div>
        <div style={{ background:"white", borderRadius:16, padding:18, marginBottom:14, boxShadow:"0 1px 8px rgba(0,0,0,0.07)" }}>
          <div style={{ fontSize:13, color:"#666", fontWeight:600, marginBottom:10 }}>📍 MARK LAND LOCATION (GPS)</div>
          <div style={{ background:"#e8f5e9", borderRadius:12, height:110, display:"flex", alignItems:"center", justifyContent:"center", marginBottom:10 }}>
            {gps ? <div style={{ textAlign:"center" }}><div style={{ fontSize:32 }}>📍</div><div style={{ color:"#2d9e5f", fontWeight:600 }}>Location Marked!</div></div>
                 : <div style={{ textAlign:"center" }}><div style={{ fontSize:32 }}>🗺️</div><div style={{ color:"#888", fontSize:12 }}>Tap to mark your land</div></div>}
          </div>
          <button onClick={()=>setGps(true)} style={{ width:"100%", padding:10, background:gps?"#e8f5e9":"linear-gradient(135deg,#2d9e5f,#1a6b3a)", color:gps?"#2d9e5f":"white", border:gps?"2px solid #2d9e5f":"none", borderRadius:12, fontSize:13, fontWeight:600, cursor:"pointer" }}>
            {gps?"✅ GPS Location Saved":"📍 Mark My Land Location"}
          </button>
        </div>
      </div>
      <button onClick={()=>area&&date&&onConfirm({crop,area:parseFloat(area),date})} style={{ position:"fixed", bottom:20, left:16, right:16, padding:16, background:area&&date?"linear-gradient(135deg,#2d9e5f,#1a6b3a)":"#ccc", color:"white", border:"none", borderRadius:16, fontSize:16, fontWeight:700, cursor:"pointer" }}>🚀 Start Cultivation</button>
    </div>
  );
};

const CropProgressScreen = ({ crop, onBack, onTaskDone, weather, weatherLoading, weatherLocation }) => {
  const [toast,setToast] = useState(false);
  const plan = generateDailyPlan(crop.totalDays, crop.landArea);
  const today = plan[crop.daysCompleted - 1] || plan[0];
  const pct = Math.round((crop.daysCompleted / crop.totalDays) * 100);
  const stages = ["Land Prep","Sowing","Early Growth","Vegetative","Flowering","Grain Fill","Maturation","Harvest"];
  const si = Math.min(Math.floor((crop.daysCompleted / crop.totalDays) * 8), 7);
  const isDone = crop.todayDone, isFinished = crop.daysCompleted >= crop.totalDays;

  const handle = () => {
    if (!isDone && !isFinished) {
      onTaskDone(crop.id);
      setToast(true);
      setTimeout(()=>setToast(false), 2500);
    }
  };

  return (
    <div style={{ background:"#f4f8f5", minHeight:"100%", paddingBottom:40 }}>
      {toast && <Toast msg={`✅ Day task done for ${crop.name}!`}/>}
      <div style={{ background:"linear-gradient(135deg,#0d4a26,#2d9e5f)", padding:"20px 20px 24px", display:"flex", alignItems:"center", gap:12 }}>
        <button onClick={onBack} style={{ background:"rgba(255,255,255,0.2)", border:"none", borderRadius:10, padding:"8px 12px", color:"white", fontSize:16, cursor:"pointer" }}>←</button>
        <div style={{ color:"white" }}><div style={{ fontSize:20, fontWeight:800 }}>{crop.icon} {crop.name}</div><div style={{ fontSize:12, opacity:0.8 }}>Progress Tracker</div></div>
      </div>
      <div style={{ padding:16 }}>
        <WeatherBar compact weather={weather} loading={weatherLoading} location={weatherLocation}/>
        <div style={{ background:"white", borderRadius:16, padding:16, marginBottom:12, marginTop:12, boxShadow:"0 1px 8px rgba(0,0,0,0.07)" }}>
          <div style={{ fontWeight:700, color:"#1a3a2a", marginBottom:12 }}>📊 Crop Profile</div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
            {[["📐 Land",`${crop.landArea} sq.ft`],["📅 Planted",crop.plantingDate],["⏱ Progress",`Day ${crop.daysCompleted}/${crop.totalDays}`],["🌾 Harvest",`In ${crop.totalDays-crop.daysCompleted} days`]].map(([k,v])=>(
              <div key={k} style={{ background:"#f8faf8", borderRadius:10, padding:10 }}><div style={{ fontSize:11, color:"#888" }}>{k}</div><div style={{ fontSize:12, fontWeight:700, color:"#1a3a2a" }}>{v}</div></div>
            ))}
          </div>
        </div>
        <div style={{ background:"white", borderRadius:16, padding:16, marginBottom:12, boxShadow:"0 1px 8px rgba(0,0,0,0.07)" }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
            <span style={{ fontWeight:700, color:"#1a3a2a" }}>🌿 Growth Stage</span>
            <span style={{ fontSize:12, color:"#2d9e5f", fontWeight:600 }}>{pct}%</span>
          </div>
          <div style={{ background:"#f0f0f0", borderRadius:10, height:10, overflow:"hidden", marginBottom:12 }}>
            <div style={{ width:`${pct}%`, height:"100%", background:"linear-gradient(90deg,#2d9e5f,#1a6b3a)", borderRadius:10, transition:"width 0.6s ease" }}/>
          </div>
          <div style={{ display:"flex", gap:4, overflowX:"auto" }}>
            {stages.map((s,i)=>(
              <div key={i} style={{ textAlign:"center", flexShrink:0 }}>
                <div style={{ width:28, height:28, borderRadius:"50%", background:i<=si?"#2d9e5f":"#e0e0e0", color:"white", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:700, margin:"0 auto 4px" }}>{i+1}</div>
                <div style={{ fontSize:9, color:i<=si?"#2d9e5f":"#aaa", width:36, lineHeight:1.2 }}>{s}</div>
              </div>
            ))}
          </div>
        </div>
        {today && (
          <div style={{ background:"linear-gradient(135deg,#e8f5e9,#c8e6c9)", borderRadius:16, padding:16, marginBottom:12, border:"2px solid #2d9e5f" }}>
            <div style={{ fontWeight:700, color:"#1a6b3a", marginBottom:8 }}>{isDone?"✅ Completed!":"📋 Today's Task — Day "+crop.daysCompleted}</div>
            <div style={{ fontSize:14, color:"#333", marginBottom:10 }}>{today.task}</div>
            <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:12 }}>
              {today.irrigation && <span style={{ background:"#2196F3", color:"white", borderRadius:20, padding:"4px 12px", fontSize:11 }}>💧 {today.waterAmount} L</span>}
              {today.fertilizer && <span style={{ background:"#FF9800", color:"white", borderRadius:20, padding:"4px 12px", fontSize:11 }}>🌿 Fertilizer</span>}
              {today.weeding && <span style={{ background:"#9C27B0", color:"white", borderRadius:20, padding:"4px 12px", fontSize:11 }}>🌾 Weeding</span>}
            </div>
            <button onClick={handle} disabled={isDone||isFinished} style={{ width:"100%", padding:12, background:isDone?"#a5d6a7":isFinished?"#ccc":"linear-gradient(135deg,#43a047,#2d9e5f)", color:"white", border:"none", borderRadius:12, fontSize:14, fontWeight:700, cursor:isDone||isFinished?"default":"pointer" }}>
              {isFinished?"🏆 Ready to Harvest!":isDone?"✅ Task Done for Today":"☑️ Mark Today's Task as Done"}
            </button>
          </div>
        )}
        <div style={{ background:"white", borderRadius:16, padding:16, boxShadow:"0 1px 8px rgba(0,0,0,0.07)" }}>
          <div style={{ fontWeight:700, color:"#1a3a2a", marginBottom:10 }}>📅 Upcoming Tasks</div>
          {plan.slice(crop.daysCompleted, crop.daysCompleted+5).map((p,i)=>(
            <div key={i} style={{ display:"flex", gap:10, marginBottom:10, alignItems:"flex-start" }}>
              <div style={{ background:"#e8f5e9", borderRadius:8, padding:"4px 10px", fontSize:11, fontWeight:700, color:"#2d9e5f", flexShrink:0 }}>Day {p.day}</div>
              <div style={{ fontSize:12, color:"#444" }}>{p.task}{p.irrigation?` 💧 ${p.waterAmount}L`:""}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const NotificationsScreen = ({ onBack, notifications, onMarkAllRead }) => {
  const unreadCount = notifications.filter(n=>!n.read).length;
  return (
    <div style={{ background:"#f4f8f5", minHeight:"100%" }}>
      <div style={{ background:"linear-gradient(135deg,#0d4a26,#2d9e5f)", padding:"20px 20px 24px" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom: unreadCount>0?10:0 }}>
          <button onClick={onBack} style={{ background:"rgba(255,255,255,0.2)", border:"none", borderRadius:10, padding:"8px 12px", color:"white", fontSize:16, cursor:"pointer" }}>←</button>
          <div style={{ color:"white", fontSize:18, fontWeight:700, flex:1 }}>🔔 Notifications</div>
          {unreadCount > 0 && (
            <button onClick={onMarkAllRead} style={{ background:"rgba(255,255,255,0.2)", border:"none", borderRadius:10, padding:"6px 12px", color:"white", fontSize:11, fontWeight:600, cursor:"pointer" }}>Mark all read</button>
          )}
        </div>
        {unreadCount > 0 && (
          <div style={{ background:"rgba(255,255,255,0.15)", borderRadius:10, padding:"6px 12px", fontSize:12, color:"white" }}>
            🔴 {unreadCount} unread notification{unreadCount>1?"s":""}
          </div>
        )}
      </div>
      <div style={{ padding:16 }}>
        {notifications.map(n => (
          <div key={n.id} className="card-in" style={{ background:"white", borderRadius:16, padding:14, marginBottom:10, boxShadow:"0 1px 8px rgba(0,0,0,0.07)", borderLeft:n.read?"none":"4px solid #2d9e5f", opacity:n.read?0.8:1 }}>
            <div style={{ display:"flex", gap:12, alignItems:"flex-start" }}>
              <span style={{ fontSize:24 }}>{n.icon}</span>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:700, color:"#1a3a2a", fontSize:14 }}>{n.title}</div>
                <div style={{ fontSize:12, color:"#555", marginTop:2 }}>{n.msg}</div>
                <div style={{ fontSize:11, color:"#aaa", marginTop:4 }}>{n.time}</div>
              </div>
              {!n.read && <div className="pulse-dot" style={{ width:9, height:9, background:"#2d9e5f", borderRadius:"50%", flexShrink:0, marginTop:6 }}/>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const SettingsScreen = ({ onBack, onLogout }) => {
  const [lang,setLang] = useState("English"); const [notifs,setNotifs] = useState(true);
  return (
    <div style={{ background:"#f4f8f5", minHeight:"100%" }}>
      <div style={{ background:"linear-gradient(135deg,#0d4a26,#2d9e5f)", padding:"20px 20px 24px", display:"flex", alignItems:"center", gap:12 }}>
        <button onClick={onBack} style={{ background:"rgba(255,255,255,0.2)", border:"none", borderRadius:10, padding:"8px 12px", color:"white", fontSize:16, cursor:"pointer" }}>←</button>
        <div style={{ color:"white", fontSize:18, fontWeight:700 }}>⚙️ Settings</div>
      </div>
      <div style={{ padding:16 }}>
        <div style={{ background:"white", borderRadius:16, padding:18, marginBottom:14, boxShadow:"0 1px 8px rgba(0,0,0,0.07)" }}>
          <div style={{ fontWeight:700, color:"#1a3a2a", marginBottom:12 }}>🌐 Language</div>
          <div style={{ display:"flex", gap:8 }}>
            {["English","Tamil","Hindi"].map(l=>(
              <button key={l} onClick={()=>setLang(l)} style={{ flex:1, padding:"10px 8px", border:l===lang?"2px solid #2d9e5f":"1.5px solid #ddd", borderRadius:12, background:l===lang?"#e8f5e9":"white", color:l===lang?"#2d9e5f":"#444", fontWeight:l===lang?700:400, cursor:"pointer", fontSize:13 }}>{l}</button>
            ))}
          </div>
        </div>
        <div style={{ background:"white", borderRadius:16, padding:18, marginBottom:14, boxShadow:"0 1px 8px rgba(0,0,0,0.07)" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
            <div style={{ fontWeight:600, color:"#1a3a2a" }}>🔔 Notifications</div>
            <div onClick={()=>setNotifs(!notifs)} style={{ width:48, height:26, background:notifs?"#2d9e5f":"#ccc", borderRadius:13, position:"relative", cursor:"pointer", transition:"background 0.2s" }}>
              <div style={{ width:22, height:22, background:"white", borderRadius:"50%", position:"absolute", top:2, left:notifs?24:2, transition:"left 0.2s", boxShadow:"0 1px 4px rgba(0,0,0,0.2)" }}/>
            </div>
          </div>
          {[["🔑 Change Password","Update login credentials"],["📱 About FarmWise","Version 1.0 · Farmer's Digital Assistant"]].map(([t,s])=>(
            <div key={t} style={{ padding:"12px 0", borderTop:"1px solid #f0f0f0", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <div><div style={{ fontWeight:600, color:"#1a3a2a", fontSize:14 }}>{t}</div><div style={{ fontSize:11, color:"#888" }}>{s}</div></div>
              <span style={{ color:"#ccc" }}>›</span>
            </div>
          ))}
        </div>
        <button onClick={onLogout} style={{ width:"100%", padding:14, background:"#fff", border:"2px solid #e74c3c", borderRadius:14, color:"#e74c3c", fontWeight:700, fontSize:15, cursor:"pointer" }}>🚪 Logout</button>
      </div>
    </div>
  );
};

// ─── BOTTOM NAV ───────────────────────────────────────────────────────────────
const BottomNav = ({ active, onChange, hasUnread }) => {
  const tabs = [
    { id:"home",          icon:"🏠", label:"Home" },
    { id:"notifications", icon:"🔔", label:"Alerts", badge: hasUnread },
    { id:"settings",      icon:"⚙️", label:"Settings" },
  ];
  return (
    <div style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:390, background:"white", borderTop:"1px solid #eee", display:"flex", justifyContent:"space-around", padding:"8px 0 10px", boxShadow:"0 -4px 20px rgba(0,0,0,0.08)", zIndex:100 }}>
      {tabs.map(t=>(
        <button key={t.id} onClick={()=>onChange(t.id)} style={{ border:"none", background:"transparent", cursor:"pointer", textAlign:"center", padding:"4px 16px", position:"relative" }}>
          <div style={{ fontSize:22, marginBottom:2 }}>{t.icon}</div>
          {t.badge && <span className="pulse-dot" style={{ position:"absolute", top:2, right:14, width:8, height:8, background:"#FF5722", borderRadius:"50%", border:"2px solid white", display:"block" }}/>}
          <div style={{ fontSize:10, color:active===t.id?"#2d9e5f":"#aaa", fontWeight:active===t.id?700:400 }}>{t.label}</div>
        </button>
      ))}
    </div>
  );
};

// ─── APP ROOT ─────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen]   = useState("login");
  const [user, setUser]       = useState("");
  const [crops, setCrops] = useState(() => {
  const saved = localStorage.getItem("farmwise_crops");
  return saved ? JSON.parse(saved) : SAMPLE_CROPS;
  });
  const [navTab, setNavTab]   = useState("home");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedCrop, setSelectedCrop]         = useState(null);
  const [viewingCrop, setViewingCrop]           = useState(null);
  const [notifications, setNotifications]       = useState(INIT_NOTIFICATIONS);
  const { weather, loading: weatherLoading, location: weatherLocation } = useWeather();
  useEffect(() => {
  localStorage.setItem("farmwise_crops", JSON.stringify(crops));
  }, [crops]);

  const hasUnread = notifications.some(n => !n.read);
  const showNav   = ["home","notifications","settings"].includes(screen);

  const handleNavChange = (tab) => { setNavTab(tab); setScreen(tab); };

  // When opening notifications: mark all read after 1.5s (user has seen them)
  const handleOpenNotifs = () => {
    setNavTab("notifications"); setScreen("notifications");
    setTimeout(() => setNotifications(prev => prev.map(n => ({ ...n, read: true }))), 1500);
  };

  const handleMarkAllRead = () => setNotifications(prev => prev.map(n => ({ ...n, read: true })));

  const handleConfirmPlanting = ({ crop, area, date }) => {
    const newCrop = {
      id: Date.now(), name: crop.name, icon: crop.icon, category: "New Crop",
      daysCompleted: 1, totalDays: crop.days > 365 ? 365 : crop.days,
      stage: "Planting", todayTask: "Land preparation — plow and level field",
      landArea: area, plantingDate: date, todayDone: false,
    };
    setCrops(prev => [...prev, newCrop]);
    setNotifications(prev => [{
      id: Date.now(), icon: "🌱",
      title: `${crop.name} Cultivation Started!`,
      msg: `Your ${crop.name} crop added. Day 1: Land preparation.`,
      time: "Just now", read: false,
    }, ...prev]);
    setScreen("home"); setNavTab("home");
  };

  const handleDeleteCrop = (id) => setCrops(prev => prev.filter(c => c.id !== id));

  const handleTaskDone = (cropId) => {
    const crop = crops.find(c => c.id === cropId);
    setCrops(prev => prev.map(c => {
      if (c.id !== cropId) return c;
      const nextDay = Math.min(c.daysCompleted + 1, c.totalDays);
      const stageNames = ["Planting","Planting","Growing","Growing","Flowering","Flowering","Maturation","Harvest"];
      const taskList   = [
        "Land preparation — plow and level field",
        "Sow seeds at proper spacing. Apply basal fertilizer.",
        "First irrigation. Monitor germination.",
        "Apply nitrogen fertilizer. Check for pests.",
        "Weed removal. Maintain irrigation schedule.",
        "Apply potassium fertilizer. Monitor flower health.",
        "Reduce irrigation. Watch for grain maturity signs.",
        "Stop irrigation. Prepare harvest tools.",
      ];
      const si = Math.min(Math.floor((nextDay / c.totalDays) * 8), 7);
      return { ...c, daysCompleted: nextDay, todayDone: true, stage: stageNames[si], todayTask: taskList[si] };
    }));
    // Milestone notifications at 25 / 50 / 75 / 100%
    if (crop) {
      const nextDay = crop.daysCompleted + 1;
      const pct = Math.round((nextDay / crop.totalDays) * 100);
      if ([25, 50, 75, 100].includes(pct)) {
        setNotifications(prev => [{
          id: Date.now(),
          icon: pct === 100 ? "🏆" : "🎉",
          title: pct === 100 ? "Harvest Ready!" : `${pct}% Complete — ${crop.name}`,
          msg: pct === 100
            ? `${crop.icon} ${crop.name} is ready to harvest!`
            : `Great progress! ${crop.name} is ${pct}% through its lifecycle.`,
          time: "Just now", read: false,
        }, ...prev]);
      }
    }
  };

  const currentViewingCrop = viewingCrop ? crops.find(c => c.id === viewingCrop.id) || viewingCrop : null;

  const renderScreen = () => {
    if (screen === "login")        return <LoginScreen onLogin={u=>{setUser(u);setScreen("home");}} onRegister={()=>setScreen("register")}/>;
    if (screen === "register")     return <RegisterScreen onBack={()=>setScreen("login")} onSuccess={u=>{setUser(u);setScreen("home");}}/>;
    if (screen === "home")         return <HomeScreen user={user} crops={crops} onViewCrop={c=>{setViewingCrop(c);setScreen("cropProgress");}} onAddCrop={()=>setScreen("categories")} onNotif={handleOpenNotifs} onDeleteCrop={handleDeleteCrop} onTaskDone={handleTaskDone} hasUnread={hasUnread} weather={weather} weatherLoading={weatherLoading} weatherLocation={weatherLocation}/>;
    if (screen === "categories")   return <CategoriesScreen onBack={()=>setScreen("home")} onSelectCategory={cat=>{setSelectedCategory(cat);setScreen("subcrops");}}/>;
    if (screen === "subcrops")     return <SubCropScreen category={selectedCategory} onBack={()=>setScreen("categories")} onSelectCrop={c=>{setSelectedCrop(c);setScreen("cropdetail");}}/>;
    if (screen === "cropdetail")   return <CropDetailScreen crop={selectedCrop} onBack={()=>setScreen("subcrops")} onStartPlanting={c=>{setSelectedCrop(c);setScreen("startplanting");}}/>;
    if (screen === "startplanting")return <StartPlantingScreen crop={selectedCrop} onBack={()=>setScreen("cropdetail")} onConfirm={handleConfirmPlanting}/>;
    if (screen === "cropProgress") return <CropProgressScreen crop={currentViewingCrop} onBack={()=>setScreen("home")} onTaskDone={handleTaskDone} weather={weather} weatherLoading={weatherLoading} weatherLocation={weatherLocation}/>;
    if (screen === "notifications")return <NotificationsScreen onBack={()=>setScreen("home")} notifications={notifications} onMarkAllRead={handleMarkAllRead}/>;
    if (screen === "settings")     return <SettingsScreen onBack={()=>setScreen("home")} onLogout={()=>{setUser("");setScreen("login");}}/>;
    return null;
  };

  return (
    <div style={{ display:"flex", justifyContent:"center", alignItems:"center", minHeight:"100vh", background:"#1a1a2e", fontFamily:"'Segoe UI', system-ui, sans-serif" }}>
      <style>{GLOBAL_CSS}</style>
      <div style={{ width:390, height:780, background:"#f4f8f5", borderRadius:40, overflow:"hidden", boxShadow:"0 30px 80px rgba(0,0,0,0.6), 0 0 0 8px #333", position:"relative", display:"flex", flexDirection:"column" }}>
        {/* Status bar */}
        <div style={{ background:"#0d4a26", color:"white", padding:"8px 20px 6px", display:"flex", justifyContent:"space-between", fontSize:11, flexShrink:0 }}>
          <span style={{ fontWeight:700 }}>{new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</span>
          <span>📶 🔋</span>
        </div>
        <div style={{ flex:1, overflowY:"auto", position:"relative" }}>
          {renderScreen()}
        </div>
        {showNav && <BottomNav active={navTab} onChange={handleNavChange} hasUnread={hasUnread}/>}
      </div>
    </div>
  );
}
