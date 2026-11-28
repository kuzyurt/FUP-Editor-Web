import React, { useState } from 'react';
import { Variable, DataType } from '../../core/types';

interface VariablePanelProps {
    variables: Variable[];
    onAdd: (isIO: boolean) => void;
    onUpdateName: (id: number, newName: string) => void;
    onUpdateAddress: (id: number, address: string) => void;
    onUpdateType: (id: number, type: DataType) => void;
    onUpdateDisplay: (id: number, newVal: string) => void;
    onToggle: (id: number) => void;
    onUpdateValue: (id: number, value: number) => void;
    onDelete: (id: number) => void;
}

const VariablePanel: React.FC<VariablePanelProps> = ({
    variables, onAdd, onUpdateName, onUpdateAddress, onUpdateType, onUpdateDisplay, onToggle, onUpdateValue, onDelete
}) => {
    const [activeTab, setActiveTab] = useState<'IO' | 'INTERNAL'>('IO');
    const types: DataType[] = ['BOOL', 'INT', 'DINT', 'REAL'];

    const ioVars = variables.filter(v => v.address.trim() !== '');
    const internalVars = variables.filter(v => v.address.trim() === '');
    const visibleVars = activeTab === 'IO' ? ioVars : internalVars;

    return (
        <div id="variable-panel" className="h-[192px] bg-panel-bg border-t border-border-col flex flex-col shrink-0">
            <div className="flex items-center border-b border-border-col bg-[#2b2b2c] px-1">
                <button
                    type="button"
                    className={`px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${activeTab === 'IO' ? 'bg-panel-bg text-white border-b-2 border-accent' : 'text-neutral-400 hover:text-neutral-200'}`}
                    onClick={() => setActiveTab('IO')}
                >
                    I/O Tags ({ioVars.length})
                </button>
                <button
                    type="button"
                    className={`px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${activeTab === 'INTERNAL' ? 'bg-panel-bg text-white border-b-2 border-accent' : 'text-neutral-400 hover:text-neutral-200'}`}
                    onClick={() => setActiveTab('INTERNAL')}
                >
                    Memory ({internalVars.length})
                </button>
                <div className="flex-grow" />
                <button
                    type="button"
                    onClick={() => onAdd(activeTab === 'IO')}
                    className="bg-accent text-white py-1 px-2.5 rounded text-[11px] font-semibold hover:opacity-90 cursor-pointer my-1 mr-1"
                >
                    + Tag
                </button>
            </div>

            <div className="overflow-y-auto flex-grow bg-bg-dark">
                <table className="w-full border-collapse text-xs table-fixed">
                    <thead>
                        <tr>
                            <th className="text-left py-1 px-2 border-b border-neutral-800 bg-panel-bg text-neutral-400 sticky top-0 z-10 w-[20%] font-medium">Name</th>
                            {activeTab === 'IO' && (
                                <th className="text-left py-1 px-2 border-b border-neutral-800 bg-panel-bg text-neutral-400 sticky top-0 z-10 w-[14%] font-medium">Address</th>
                            )}
                            <th className="text-left py-1 px-2 border-b border-neutral-800 bg-panel-bg text-neutral-400 sticky top-0 z-10 w-[14%] font-medium">Type</th>
                            <th className="text-left py-1 px-2 border-b border-neutral-800 bg-panel-bg text-neutral-400 sticky top-0 z-10 w-[28%] font-medium">Comment</th>
                            <th className="text-left py-1 px-2 border-b border-neutral-800 bg-panel-bg text-neutral-400 sticky top-0 z-10 w-[16%] font-medium">Value</th>
                            <th className="py-1 px-2 border-b border-neutral-800 bg-panel-bg sticky top-0 z-10 w-[8%]"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleVars.map(v => (
                            <tr key={v.id} className="border-b border-neutral-800/70 hover:bg-white/[0.03] group">
                                <td className="py-0.5 px-2">
                                    <input
                                        className="bg-transparent border border-transparent text-neutral-200 w-full text-xs px-1 py-0.5 focus:border-accent focus:bg-neutral-800 focus:outline-none rounded-xs font-mono"
                                        value={v.name}
                                        onChange={(e) => onUpdateName(v.id, e.target.value)}
                                        placeholder="Tag"
                                    />
                                </td>
                                {activeTab === 'IO' && (
                                    <td className="py-0.5 px-2">
                                        <input
                                            className="bg-transparent border border-transparent w-full text-xs px-1 py-0.5 focus:border-accent focus:bg-neutral-800 focus:outline-none rounded-xs font-mono text-amber-400"
                                            value={v.address}
                                            placeholder="%I0.0"
                                            onChange={(e) => onUpdateAddress(v.id, e.target.value)}
                                        />
                                    </td>
                                )}
                                <td className="py-0.5 px-2">
                                    <select
                                        className="bg-transparent border border-transparent text-neutral-300 w-full text-xs px-1 py-0.5 focus:border-accent focus:bg-neutral-800 focus:outline-none rounded-xs cursor-pointer"
                                        value={v.dataType}
                                        onChange={(e) => onUpdateType(v.id, e.target.value as DataType)}
                                    >
                                        {types.map(t => <option key={t} value={t} className="bg-[#2d2d2d]">{t}</option>)}
                                    </select>
                                </td>
                                <td className="py-0.5 px-2">
                                    <input
                                        className="bg-transparent border border-transparent text-neutral-400 w-full text-xs px-1 py-0.5 focus:border-accent focus:bg-neutral-800 focus:outline-none rounded-xs"
                                        value={v.displayName}
                                        placeholder="—"
                                        onChange={(e) => onUpdateDisplay(v.id, e.target.value)}
                                    />
                                </td>
                                <td className="py-0.5 px-2">
                                    {v.dataType === 'BOOL' ? (
                                        <button
                                            type="button"
                                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer inline-block w-12 text-center ${v.value ? 'bg-[#1e5e1e] text-[#4ec9b0]' : 'bg-[#5e1e1e] text-[#f14c4c]'}`}
                                            onClick={() => onToggle(v.id)}
                                        >
                                            {v.value ? 'TRUE' : 'FALSE'}
                                        </button>
                                    ) : (
                                        <input
                                            type="number"
                                            className="text-[#00f0ff] font-mono text-xs bg-black/30 px-1.5 py-0.5 rounded-xs w-full border border-transparent focus:border-accent outline-none"
                                            value={typeof v.value === 'number' && !Number.isNaN(v.value) ? v.value : 0}
                                            onChange={(e) => {
                                                const val = e.target.value.trim();
                                                if (val === '') { onUpdateValue(v.id, 0); return; }
                                                const parsed = parseFloat(val);
                                                if (!Number.isNaN(parsed)) onUpdateValue(v.id, parsed);
                                            }}
                                            step={v.dataType === 'REAL' ? 0.1 : 1}
                                        />
                                    )}
                                </td>
                                <td className="py-0.5 px-2 text-center">
                                    <button
                                        type="button"
                                        title="Delete tag"
                                        className="text-neutral-500 hover:text-red-400 font-bold opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                        onClick={() => onDelete(v.id)}
                                    >
                                        ✕
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {visibleVars.length === 0 && (
                            <tr>
                                <td colSpan={activeTab === 'IO' ? 6 : 5} className="text-center p-4 text-neutral-600 text-xs">
                                    No tags
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default VariablePanel;
