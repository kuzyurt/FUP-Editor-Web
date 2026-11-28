import React from 'react';
import { NodeData, Variable } from '../../core/types';

const getNodeName = (n: NodeData) => n.varName || `${n.type} ${n.id}`;

const getVarMeta = (n: NodeData, variables: Variable[]) => {
    if (!n.varName) return { val: n.state, dataType: 'BOOL' as const, isNumeric: false };
    const v = variables.find(x => x.name === n.varName);
    if (!v) return { val: n.state, dataType: 'BOOL' as const, isNumeric: false };
    const isNumeric = v.dataType === 'INT' || v.dataType === 'DINT' || v.dataType === 'REAL';
    return { val: v.value, dataType: v.dataType, isNumeric };
};

interface OutputRackProps {
    nodes: NodeData[];
    variables: Variable[];
    onClose: () => void;
}

export const SimulationOutputRack: React.FC<OutputRackProps> = ({ nodes, variables, onClose }) => {
    const outputs = nodes.filter(n => n.type === 'OUTPUT' && n.varName);

    return (
        <div className="px-5 py-2 flex justify-center items-center gap-8 bg-[#242426] border-b-2 border-[#111] shadow-md h-[92px] relative shrink-0 overflow-x-auto">
            <div className="absolute top-1/2 left-0 right-0 h-1.5 bg-[#38383a] -mt-0.5 z-0" />
            <div className="absolute left-3 top-2.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase text-emerald-400 z-10">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live
            </div>

            {outputs.length === 0 && (
                <div className="text-neutral-500 text-xs z-10">No outputs</div>
            )}

            {outputs.map(n => {
                const { val, dataType, isNumeric } = getVarMeta(n, variables);
                return (
                    <div key={n.id} className="flex flex-col items-center z-10 shrink-0">
                        {isNumeric ? (
                            <div className="min-w-[84px] px-2 h-[38px] bg-black border border-neutral-600 rounded flex items-center justify-center font-mono text-lg text-[#00f0ff]">
                                {Number(val).toFixed(dataType === 'REAL' ? 2 : 0)}
                            </div>
                        ) : (
                            <div
                                className={`w-[38px] h-[38px] rounded-full border-2 border-[#111] transition-all duration-100 ${
                                    val
                                        ? 'bg-[radial-gradient(circle_at_30%_30%,_#fff,_#ffeb3b,_#ff9800)] shadow-[0_0_14px_#ff9800] border-[#aa6600]'
                                        : 'bg-[radial-gradient(circle_at_30%_30%,_#555,_#222)] shadow-[inset_0_0_8px_rgba(0,0,0,0.8)]'
                                }`}
                            />
                        )}
                        <div className="mt-1 font-mono text-[10px] text-neutral-200 bg-black/80 px-1.5 py-0.5 rounded">
                            {getNodeName(n)}
                        </div>
                    </div>
                );
            })}

            <button
                type="button"
                className="absolute top-3 right-3 bg-[#c9413d] text-white px-3 py-1.5 text-xs font-semibold hover:bg-red-600 transition-colors shadow rounded cursor-pointer z-20"
                onClick={onClose}
            >
                Exit Sim
            </button>
        </div>
    );
};

interface InputRackProps {
    nodes: NodeData[];
    variables: Variable[];
    onToggleNode: (node: NodeData) => void;
    onSetNode: (node: NodeData, state: boolean) => void;
    onSetValue: (node: NodeData, value: number) => void;
}

export const SimulationInputRack: React.FC<InputRackProps> = ({
    nodes, variables, onToggleNode, onSetNode, onSetValue
}) => {
    const inputs = nodes.filter(n => ['INPUT', 'PUSH', 'SENSOR'].includes(n.type) && n.varName);

    return (
        <div className="px-5 py-2 flex justify-center items-center gap-8 bg-gradient-to-b from-[#2a2a2c] to-[#1c1c1e] border-t border-neutral-600 shadow-md h-[128px] shrink-0 overflow-x-auto">
            {inputs.length === 0 && (
                <div className="text-neutral-500 text-xs">No inputs</div>
            )}

            {inputs.map(n => {
                const { val, isNumeric } = getVarMeta(n, variables);
                return (
                    <div key={n.id} className="flex flex-col items-center shrink-0">
                        <div className="mb-1 flex items-center justify-center h-[68px]">
                            {isNumeric ? (
                                <div className="flex flex-col items-center gap-1">
                                    <input
                                        type="number"
                                        className="w-[84px] bg-black text-[#00f0ff] font-mono text-center p-1 border border-neutral-600 rounded text-sm focus:outline-none focus:border-accent"
                                        value={Number.isNaN(Number(val)) ? 0 : Number(val)}
                                        onChange={(e) => {
                                            const raw = e.target.value.trim();
                                            if (raw === '') { onSetValue(n, 0); return; }
                                            const parsed = parseFloat(raw);
                                            if (!Number.isNaN(parsed)) onSetValue(n, parsed);
                                        }}
                                    />
                                    <div className="flex gap-1">
                                        <button type="button" className="bg-neutral-700 px-2 py-0.5 rounded text-[10px] hover:bg-accent cursor-pointer" onClick={() => onSetValue(n, Number(val) - 1)}>-1</button>
                                        <button type="button" className="bg-neutral-700 px-2 py-0.5 rounded text-[10px] hover:bg-accent cursor-pointer" onClick={() => onSetValue(n, Number(val) + 1)}>+1</button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    {n.type === 'INPUT' && (
                                        <div
                                            className="w-[34px] h-[54px] bg-[#151515] rounded-sm p-1 shadow-xl cursor-pointer transition-transform active:scale-95"
                                            onClick={() => onToggleNode(n)}
                                        >
                                            <div className={`w-full h-full rounded-sm flex flex-col justify-between items-center py-1 ${val ? 'bg-gradient-to-b from-[#444] via-[#222] to-[#111]' : 'bg-gradient-to-b from-[#111] via-[#222] to-[#444]'}`}>
                                                <span className="text-[9px] font-bold text-neutral-500">I</span>
                                                <div className={`w-2 h-2 rounded-full ${val ? 'bg-[#0f0] shadow-[0_0_8px_#0f0]' : 'bg-neutral-800'}`} />
                                                <span className="text-[9px] font-bold text-neutral-500">O</span>
                                            </div>
                                        </div>
                                    )}
                                    {n.type === 'PUSH' && (
                                        <div
                                            className="w-[50px] h-[50px] rounded-full bg-[radial-gradient(circle,_#007acc_0%,_#004c80_100%)] shadow-[0_4px_8px_rgba(0,0,0,0.6),inset_0_2px_3px_rgba(255,255,255,0.4)] border-3 border-[#1a1a1a] cursor-pointer transition-all duration-100 active:scale-90"
                                            onMouseDown={() => onSetNode(n, true)}
                                            onMouseUp={() => onSetNode(n, false)}
                                            onMouseLeave={() => onSetNode(n, false)}
                                            onTouchStart={(e) => { e.preventDefault(); onSetNode(n, true); }}
                                            onTouchEnd={(e) => { e.preventDefault(); onSetNode(n, false); }}
                                        />
                                    )}
                                    {n.type === 'SENSOR' && (
                                        <div
                                            className="w-[22px] h-[64px] bg-[linear-gradient(90deg,_#b8860b_0%,_#f3e5ab_40%,_#b8860b_100%)] border border-[#705000] relative cursor-pointer shadow-lg"
                                            onClick={() => onToggleNode(n)}
                                        >
                                            <div className="absolute -top-[4px] left-0 right-0 h-[4px] bg-[#333]" />
                                            <div className={`absolute bottom-1.5 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full ${val ? 'bg-yellow-400 shadow-[0_0_8px_yellow]' : 'bg-red-900'}`} />
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                        <div className="font-mono text-[10px] text-neutral-200 bg-black/80 px-1.5 py-0.5 rounded">
                            {getNodeName(n)}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};
