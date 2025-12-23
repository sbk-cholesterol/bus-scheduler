import React, { useState, useRef } from 'react';

export function BusScheduler() {
  const [inputText, setInputText] = useState("0700-0800 7\n0800-1000 10");
  const [outputText, setOutputText] = useState("");
  const [isSmartPushEnabled, setIsSmartPushEnabled] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  
  const fileInputRef = useRef(null);

  const timeToMinutes = (tStr) => {
    try {
      if (tStr.length !== 4 || isNaN(tStr)) throw new Error();
      return parseInt(tStr.slice(0, 2)) * 60 + parseInt(tStr.slice(2));
    } catch {
      throw new Error(`Invalid time format: "${tStr}". Use HHMM (e.g., 0700).`);
    }
  };

  const minutesToTime = (mins) => {
    let adjustedMins = mins % 1440;
    const h = Math.floor(adjustedMins / 60);
    const m = adjustedMins % 60;
    return `${h.toString().padStart(2, '0')}${m.toString().padStart(2, '0')}`;
  };

  const handleGenerate = () => {
    setErrorMsg("");
    const lines = inputText.split('\n');
    let lastGlobalBusMins = null;
    
    let inputChunk = [];
    let outputChunk = [];

    try {
      for (let line of lines) {
        if (!line.trim()) continue;

        const parts = line.trim().split(/\s+/); 
        if (parts.length !== 2) {
          throw new Error(`Invalid format in line: "${line}". Expected "HHMM-HHMM Freq"`);
        }

        const rangePart = parts[0];
        const freq = parseInt(parts[1]);

        if (isNaN(freq)) {
          throw new Error(`Invalid frequency in line: "${line}"`);
        }

        const rangeSplit = rangePart.split('-');
        if (rangeSplit.length !== 2) {
          throw new Error(`Invalid range format in line: "${line}"`);
        }

        const startMins = timeToMinutes(rangeSplit[0]);
        let endMins = timeToMinutes(rangeSplit[1]);

        if (endMins < startMins) {
          endMins += 1440;
        }

        let current = startMins;
        if (isSmartPushEnabled && lastGlobalBusMins !== null) {
          const minAllowableTime = lastGlobalBusMins + freq;
          
          if (current < minAllowableTime) {
            if (minAllowableTime - current < 120) {
              current = minAllowableTime;
            }
          }
        }

        let lineTimes = [];
        while (current <= endMins) {
          lineTimes.push(current);
          lastGlobalBusMins = current;
          current += freq;
        }

        const displayTimes = lineTimes.map(m => minutesToTime(m)).join(" ");
        
        inputChunk.push(line.trim());
        outputChunk.push(displayTimes);
      }

      const finalOutput = [
        ...inputChunk,
        "-".repeat(50),
        ...outputChunk
      ].join("\n");

      setOutputText(finalOutput);

    } catch (err) {
      setErrorMsg(err.message);
      setOutputText("");
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      setInputText(evt.target.result);
      setErrorMsg(""); // Clear errors on fresh load
    };
    reader.readAsText(file);
    // Reset value so same file can be selected again
    e.target.value = ''; 
  };

  const handleSaveFile = () => {
    if (!outputText) {
      setErrorMsg("Nothing to save! Generate a schedule first.");
      return;
    }
    
    const blob = new Blob([outputText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = "bus_schedule_output.txt";
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="container mt-5" style={{ maxWidth: '800px' }}>
      <div className="card shadow">
        <div className="card-header bg-primary text-white">
          <h4 className="mb-0">Bus Scheduler</h4>
        </div>
        
        <div className="card-body">
          <div className="alert alert-info py-2 mb-3">
            <small><strong>Format:</strong> HHMM-HHMM Frequency (e.g. <code>0700-0800 7</code>)</small>
          </div>

          <div className="mb-3">
            <label className="form-label fw-bold">Input Schedules:</label>
            <textarea 
              className="form-control" 
              rows="6"
              style={{ fontFamily: 'monospace' }}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            ></textarea>
          </div>

          <div className="form-check mb-3">
            <input 
              className="form-check-input" 
              type="checkbox" 
              id="smartPush"
              checked={isSmartPushEnabled}
              onChange={(e) => setIsSmartPushEnabled(e.target.checked)}
            />
            <label className="form-check-label" htmlFor="smartPush">
              Auto-Push Start Times (Maintain Frequency Gap)
            </label>
          </div>

          {errorMsg && (
            <div className="alert alert-danger">
              {errorMsg}
            </div>
          )}

          <div className="d-flex gap-2 mb-4">
            <input 
              type="file" 
              ref={fileInputRef} 
              style={{ display: 'none' }} 
              accept=".txt"
              onChange={handleFileUpload}
            />
            
            <button 
              className="btn btn-outline-secondary" 
              onClick={() => fileInputRef.current.click()}
            >
              📂 Load Input
            </button>

            <button 
              className="btn btn-primary px-4 fw-bold" 
              onClick={handleGenerate}
            >
              ▶ Generate
            </button>

            <button 
              className="btn btn-outline-success" 
              onClick={handleSaveFile}
            >
              💾 Save Output
            </button>
          </div>

          <div className="mb-3">
            <label className="form-label fw-bold">Generated Departure Times:</label>
            <textarea 
              className="form-control bg-light" 
              rows="10"
              style={{ fontFamily: 'monospace' }}
              readOnly
              value={outputText}
            ></textarea>
          </div>

        </div>
      </div>
    </div>
  );
}