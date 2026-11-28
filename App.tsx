import React, { useCallback, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import Sidebar from './components/panels/Sidebar';
import Canvas from './components/canvas/Canvas';
import VariablePanel from './components/panels/VariablePanel';
import { SimulationOutputRack, SimulationInputRack } from './components/simulation/SimulationOverlay';
import SCLModal from './components/modals/SCLModal';
import TruthTableModal from './components/modals/TruthTableModal';
import { AppState, CanvasHandle } from './core/types';
import { generateSCL } from './engine/sclCompiler';
import { EXAMPLES, EXAMPLE_OPTIONS } from './examples/data';

const INITIAL_STATE: AppState = {
    nodes: [],
    connections: [],
    variables: [
        { id: 1, name: 'Start_Btn', address: '%I0.0', dataType: 'BOOL', displayName: 'System Start', value: false },
        { id: 2, name: 'Stop_Btn', address: '%I0.1', dataType: 'BOOL', displayName: 'System Stop', value: false },
        { id: 3, name: 'Motor_Out', address: '%Q0.0', dataType: 'BOOL', displayName: 'Main Conveyor', value: false }
    ],
    nextId: 1,
    nextVarId: 4
};

const App = () => {
    const appState = useRef<AppState>(JSON.parse(JSON.stringify(INITIAL_STATE)));

    const canvasRef = useRef<CanvasHandle>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [, setTick] = useState(0);
    const [resetKey, setResetKey] = useState(0);
    const [isSimMode, setIsSimMode] = useState(false);
    const [showSCL, setShowSCL] = useState(false);
    const [sclCode, setSCLCode] = useState("");
    const [showTruthTable, setShowTruthTable] = useState(false);
    const [notice, setNotice] = useState<{ msg: string; kind: 'error' | 'info' } | null>(null);

    const forceUpdate = useCallback(() => setTick(t => t + 1), []);

    const showNotice = (msg: string, kind: 'error' | 'info' = 'info') => {
        setNotice({ msg, kind });
        setTimeout(() => setNotice(prev => (prev?.msg === msg ? null : prev)), 3000);
    };

    const handleLoadExample = (key: string) => {
        if (EXAMPLES[key]) {
            appState.current = JSON.parse(JSON.stringify(EXAMPLES[key]));
            setResetKey(k => k + 1);
        }
    };

    const handleSave = () => {
        const blob = new Blob([JSON.stringify(appState.current, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = "project.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const handleLoadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = (ev) => {
            try {
                const parsed = JSON.parse(String(ev.target?.result ?? ''));
                if (
                    !parsed ||
                    !Array.isArray(parsed.nodes) ||
                    !Array.isArray(parsed.connections) ||
                    !Array.isArray(parsed.variables)
                ) {
                    throw new Error('Invalid schema');
                }
                appState.current = {
                    nodes: parsed.nodes,
                    connections: parsed.connections,
                    variables: parsed.variables,
                    nextId: typeof parsed.nextId === 'number' ? parsed.nextId : parsed.nodes.length + 1,
                    nextVarId: typeof parsed.nextVarId === 'number' ? parsed.nextVarId : parsed.variables.length + 1
                };
                setResetKey(k => k + 1);
                showNotice('Project loaded');
            } catch {
                showNotice('Invalid project JSON', 'error');
            } finally {
                e.target.value = '';
            }
        };
        r.readAsText(f);
    };

    const handleExportPDF = () => {
        if (!canvasRef.current) return;
        const imgData = canvasRef.current.getExportImage('image/jpeg');
        if (!imgData) {
            showNotice("Canvas is empty", 'error');
            return;
        }

        const pdf = new jsPDF({
            orientation: 'landscape',
            unit: 'px',
            format: 'a4'
        });

        const img = new Image();
        img.onerror = () => showNotice("PDF export failed", 'error');
        img.onload = () => {
            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            const margin = 16;
            const ratio = Math.min((pageWidth - margin * 2) / img.width, (pageHeight - margin * 2) / img.height);
            const w = Math.max(1, img.width * ratio);
            const h = Math.max(1, img.height * ratio);
            const x = (pageWidth - w) / 2;
            const y = (pageHeight - h) / 2;
            pdf.addImage(imgData, 'JPEG', x, y, w, h);
            pdf.save("plc-logic.pdf");
        };
        img.src = imgData;
    };

    const handleExportImage = () => {
        if (!canvasRef.current) return;
        const imgData = canvasRef.current.getExportImage('image/jpeg');
        if (!imgData) {
            showNotice("Canvas is empty", 'error');
            return;
        }
        const a = document.createElement('a');
        a.href = imgData;
        a.download = 'plc-diagram.jpg';
        a.click();
    };

    const getUniqueVarId = () => {
        const maxExisting = appState.current.variables.reduce((m, v) => Math.max(m, v.id), 0);
        const id = Math.max(appState.current.nextVarId, maxExisting + 1);
        appState.current.nextVarId = id + 1;
        return id;
    };

    return (
        <div className="h-screen flex flex-col bg-bg-dark text-text-col overflow-hidden relative">
            {showSCL && <SCLModal code={sclCode} onClose={() => setShowSCL(false)} />}
            {showTruthTable && (
                <TruthTableModal
                    nodes={appState.current.nodes}
                    connections={appState.current.connections}
                    variables={appState.current.variables}
                    onClose={() => setShowTruthTable(false)}
                />
            )}

            {notice && (
                <div className={`fixed top-12 right-3 z-[2500] px-3 py-1.5 rounded text-xs font-medium shadow-lg border ${
                    notice.kind === 'error'
                        ? 'bg-red-950/90 border-red-500 text-red-200'
                        : 'bg-neutral-900/95 border-accent text-neutral-100'
                }`}>
                    {notice.msg}
                </div>
            )}

            {isSimMode ? (
                <SimulationOutputRack
                    nodes={appState.current.nodes}
                    variables={appState.current.variables}
                    onClose={() => setIsSimMode(false)}
                />
            ) : (
                <header id="toolbar" className="h-[42px] bg-panel-bg border-b border-border-col px-3 flex items-center gap-2 shrink-0">
                    <span className="text-xs font-bold tracking-wide text-neutral-100 mr-1">FUP Editor</span>

                    <select
                        aria-label="Examples"
                        className="bg-neutral-800 text-neutral-100 text-xs px-2 py-1 border border-neutral-600 rounded outline-none cursor-pointer hover:border-accent"
                        onChange={(e) => {
                            if (!e.target.value) return;
                            handleLoadExample(e.target.value);
                            e.target.value = "";
                        }}
                        defaultValue=""
                    >
                        <option value="" disabled>Examples...</option>
                        {EXAMPLE_OPTIONS.map(opt => (
                            <option key={opt.key} value={opt.key}>{opt.label}</option>
                        ))}
                    </select>

                    <div className="flex-grow" />

                    <button
                        type="button"
                        className="bg-[#2d8a2d] text-white px-2.5 py-1 rounded text-xs font-semibold hover:opacity-90 cursor-pointer"
                        onClick={() => setIsSimMode(true)}
                    >
                        ▶ Simulate
                    </button>
                    <button
                        type="button"
                        className="bg-accent text-white px-2.5 py-1 rounded text-xs font-medium hover:opacity-90 cursor-pointer"
                        onClick={() => setShowTruthTable(true)}
                    >
                        Truth Table
                    </button>
                    <button
                        type="button"
                        className="bg-neutral-700 text-neutral-100 px-2.5 py-1 rounded text-xs font-medium hover:bg-neutral-600 cursor-pointer"
                        onClick={() => {
                            setSCLCode(generateSCL(appState.current.nodes, appState.current.connections, appState.current.variables));
                            setShowSCL(true);
                        }}
                    >
                        SCL
                    </button>

                    <div className="w-px h-4 bg-neutral-700 mx-0.5" />

                    <button type="button" className="bg-neutral-800 border border-neutral-700 text-neutral-200 px-2.5 py-1 rounded text-xs hover:border-accent cursor-pointer" onClick={handleSave}>Save</button>
                    <button type="button" className="bg-neutral-800 border border-neutral-700 text-neutral-200 px-2.5 py-1 rounded text-xs hover:border-accent cursor-pointer" onClick={() => fileInputRef.current?.click()}>Load</button>
                    <input ref={fileInputRef} type="file" id="file-upload" className="hidden" onChange={handleLoadFile} accept=".json" />

                    <button type="button" className="bg-neutral-800 border border-neutral-700 text-neutral-200 px-2 py-1 rounded text-xs hover:border-accent cursor-pointer" onClick={handleExportImage}>JPG</button>
                    <button type="button" className="bg-neutral-800 border border-neutral-700 text-neutral-200 px-2 py-1 rounded text-xs hover:border-accent cursor-pointer" onClick={handleExportPDF}>PDF</button>

                    <div className="w-px h-4 bg-neutral-700 mx-0.5" />

                    <button
                        type="button"
                        className="text-red-400 hover:bg-red-950/60 border border-transparent hover:border-red-700/60 px-2 py-1 rounded text-xs font-medium cursor-pointer transition-colors"
                        onClick={() => {
                            appState.current = { nodes: [], connections: [], variables: [], nextId: 1, nextVarId: 1 };
                            setResetKey(k => k + 1);
                        }}
                    >
                        Clear
                    </button>
                </header>
            )}

            <div id="main-area" className="flex flex-grow relative min-h-0 overflow-hidden">
                {!isSimMode && (
                    <Sidebar onDragStart={(e, type) => e.dataTransfer.setData("type", type)} />
                )}
                <Canvas
                    ref={canvasRef}
                    key={resetKey}
                    appState={appState}
                    onSelectNode={() => {}}
                    onUpdateUI={forceUpdate}
                    isSimMode={isSimMode}
                />
            </div>

            {isSimMode ? (
                <SimulationInputRack
                    nodes={appState.current.nodes}
                    variables={appState.current.variables}
                    onToggleNode={(n) => {
                        if (n.varName) {
                            const v = appState.current.variables.find(x => x.name === n.varName);
                            if (v && v.dataType === 'BOOL') {
                                v.value = !v.value;
                                n.state = Boolean(v.value);
                            } else if (!v) {
                                n.state = !n.state;
                            }
                        } else {
                            n.state = !n.state;
                        }
                        forceUpdate();
                    }}
                    onSetNode={(n, s) => {
                        n.state = s;
                        if (n.varName) {
                            const v = appState.current.variables.find(x => x.name === n.varName);
                            if (v && v.dataType === 'BOOL') v.value = s;
                        }
                        forceUpdate();
                    }}
                    onSetValue={(n, val) => {
                        if (n.varName) {
                            const v = appState.current.variables.find(x => x.name === n.varName);
                            if (v) { v.value = val; n.state = val; }
                        }
                        forceUpdate();
                    }}
                />
            ) : (
                <VariablePanel
                    variables={appState.current.variables}
                    onAdd={(io) => {
                        const id = getUniqueVarId();
                        appState.current.variables.push({
                            id,
                            name: `Var_${id}`,
                            address: io ? `%I0.${id}` : '',
                            dataType: 'BOOL',
                            displayName: '',
                            value: false
                        });
                        forceUpdate();
                    }}
                    onUpdateName={(id, newName) => {
                        const v = appState.current.variables.find(x => x.id === id);
                        if (!v) return;
                        const oldName = v.name;
                        v.name = newName;
                        appState.current.nodes.forEach(n => {
                            if (n.varName === oldName) n.varName = newName;
                        });
                        forceUpdate();
                    }}
                    onUpdateAddress={(id, addr) => {
                        const v = appState.current.variables.find(x => x.id === id);
                        if (v) v.address = addr;
                        forceUpdate();
                    }}
                    onUpdateType={(id, type) => {
                        const v = appState.current.variables.find(x => x.id === id);
                        if (v) { v.dataType = type; v.value = type === 'BOOL' ? false : 0; }
                        forceUpdate();
                    }}
                    onUpdateDisplay={(id, d) => {
                        const v = appState.current.variables.find(x => x.id === id);
                        if (v) v.displayName = d;
                        forceUpdate();
                    }}
                    onToggle={(id) => {
                        const v = appState.current.variables.find(x => x.id === id);
                        if (v && v.dataType === 'BOOL') v.value = !v.value;
                        forceUpdate();
                    }}
                    onUpdateValue={(id, val) => {
                        const v = appState.current.variables.find(x => x.id === id);
                        if (v) v.value = val;
                        forceUpdate();
                    }}
                    onDelete={(id) => {
                        const target = appState.current.variables.find(x => x.id === id);
                        appState.current.variables = appState.current.variables.filter(x => x.id !== id);
                        if (target) {
                            appState.current.nodes.forEach(n => {
                                if (n.varName === target.name) n.varName = null;
                            });
                        }
                        forceUpdate();
                    }}
                />
            )}
        </div>
    );
};

export default App;
