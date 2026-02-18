import React, { useState, useMemo } from "https://esm.sh/react";
import { createRoot } from "https://esm.sh/react-dom/client";

// --- MOCK DATA FROM YOUR GOOGLE SHEET ---
const RAW_DATA = [
    {
        "Team Name": "River Otters",
        "Age Division": "U5/6",
        "Practice Days (first choice)": "Monday, Tuesday",
        "Practice Start Time (First choice)": "1899-12-31T17:30:00.000Z",
        "Practice End Time (First choice)": "1899-12-31T18:30:00.000Z",
        "Comments": "I coach two teams so I'd like to get them back to back."
    },
    {
        "Team Name": "Neon Ninjas",
        "Age Division": "U9/10",
        "Practice Days (first choice)": "Monday, Wednesday",
        "Practice Start Time (First choice)": "1899-12-31T18:15:00.000Z",
        "Practice End Time (First choice)": "1899-12-31T19:15:00.000Z",
        "Comments": "Coaching both U6 and U10"
    }
];

const FIELDS = ["Field 1N", "Field 1S", "Field 6A E", "Field 6A W"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const TIMES = ["5:00 PM", "5:15 PM", "5:30 PM", "5:45 PM", "6:00 PM", "6:15 PM", "6:30 PM", "6:45 PM", "7:00 PM", "7:15 PM", "7:30 PM", "7:45 PM", "8:00 PM"];

// --- UTILITIES ---
const parseRequest = (req) => {
    const start = new Date(req["Practice Start Time (First choice)"]);
    const end = new Date(req["Practice End Time (First choice)"]);

    // Calculate duration in minutes and round to nearest 15
    const diffMs = end - start;
    const diffMins = Math.round(diffMs / 60000 / 15) * 15;

    return {
        team: req["Team Name"],
        division: req["Age Division"],
        days: req["Practice Days (first choice)"].split(", "),
        timeStr: start.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
        duration: diffMins,
        slotSpan: diffMins / 15,
        comments: req["Comments"]
    };
};

const App = () => {
    const [currentDay, setCurrentDay] = useState("Monday");
    const [selectedReqIndex, setSelectedReqIndex] = useState(0);
    const [hoveredCell, setHoveredCell] = useState(null);

    const parsedRequests = useMemo(() => RAW_DATA.map(parseRequest), []);
    const activeRequest = parsedRequests[selectedReqIndex];

    return (
        <div className="dashboard-container">
            {/* 1. SIDEBAR: REQUESTS */}
            <div className="sidebar">
                <h3>Practice Requests</h3>
                {parsedRequests.map((req, i) => (
                    <div
                        key={i}
                        className={`request-card ${selectedReqIndex === i ? 'active' : ''}`}
                        onClick={() => setSelectedReqIndex(i)}
                    >
                        <strong>{req.team}</strong> ({req.division})
                        <div style={{ fontSize: '11px', marginTop: '5px', color: '#64748b' }}>
                            Req: {req.days.join('/')} @ {req.timeStr} ({req.duration}m)
                        </div>
                        {req.comments && <div style={{ fontStyle: 'italic', fontSize: '10px', marginTop: '5px' }}>"{req.comments}"</div>}
                    </div>
                ))}
            </div>

            {/* 2. MAIN AREA: PAGER + GRID */}
            <div className="main-content">
                <div className="day-pager">
                    {DAYS.map(day => (
                        <button
                            key={day}
                            className={`day-btn ${currentDay === day ? 'active' : ''}`}
                            onClick={() => setCurrentDay(day)}
                        >
                            {day}
                        </button>
                    ))}
                </div>

                <div className="scheduler-card" style={{ border: '1px solid #e2e8f0' }}>
                    <div className="grid-container">
                        <div className="header-cell">TIME</div>
                        {FIELDS.map(f => <div key={f} className="header-cell">{f}</div>)}

                        {TIMES.map((time, tIdx) => (
                            <React.Fragment key={time}>
                                <div className="time-cell">{time}</div>
                                {FIELDS.map((field, fIdx) => {
                                    const isStart = hoveredCell?.fIdx === fIdx && hoveredCell?.tIdx === tIdx;
                                    const isHovered = hoveredCell?.fIdx === fIdx &&
                                        tIdx >= hoveredCell.tIdx &&
                                        tIdx < (hoveredCell.tIdx + activeRequest.slotSpan);
                                    const isInvalid = isHovered && (hoveredCell.tIdx + activeRequest.slotSpan > TIMES.length);

                                    return (
                                        <div
                                            key={`${fIdx}-${tIdx}`}
                                            className={`slot ${isHovered ? 'highlighted' : ''}`}
                                            onMouseEnter={() => setHoveredCell({ fIdx, tIdx })}
                                            onMouseLeave={() => setHoveredCell(null)}
                                        >
                                            {isStart && (
                                                <div className={`ghost-preview ${isInvalid ? 'invalid-preview' : ''}`}>
                                                    <div style={{ fontWeight: 'bold' }}>{activeRequest.team}</div>
                                                    <div>{activeRequest.duration}m</div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </React.Fragment>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

const root = createRoot(document.getElementById('root'));
root.render(<App />);