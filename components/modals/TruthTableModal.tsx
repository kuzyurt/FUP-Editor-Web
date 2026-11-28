import React, { useMemo } from 'react';
import { NodeData, Connection, Variable } from '../../core/types';
import { generateTruthTableData } from '../../engine/truthTableGenerator';

interface TruthTableModalProps {
    nodes: NodeData[];
    connections: Connection[];
    variables: Variable[];
    onClose: () => void;
}

const TruthTableModal: React.FC<TruthTableModalProps> = ({ nodes, connections, variables, onClose }) => {
    const result = useMemo(() => {
        return generateTruthTableData(nodes, connections, variables);
    }, [nodes, connections, variables]);

    const tableData = result.rows;
    const hasData = tableData.length > 0;
    const isSeq = hasData && tableData[0].isSequential;

    const inputHeaders = hasData ? tableData[0].inputs.map(i => i.name) : [];
    const stateHeaders = hasData ? tableData[0].states.map(s => s.name) : [];
    const outputHeaders = hasData ? tableData[0].outputs.map(o => o.name) : [];

    return (
        <div className="fixed inset-0 bg-black/80 flex justify-center items-center z-[2000] p-6 backdrop-blur-xs">
            <div className="bg-bg-dark border border-border-col rounded-md shadow-2xl w-full max-w-6xl flex flex-col h-[85vh]">
                <div className="flex justify-between items-center px-4 py-2.5 border-b border-neutral-800 bg-panel-bg rounded-t-md">
                    <div className="flex items-center gap-3">
                        <h3 className="text-neutral-100 font-semibold text-xs tracking-wider uppercase">
                            {isSeq ? 'State Transition Table' : 'Truth Table'}
                        </h3>
                        {isSeq && (
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-purple-950/60 text-purple-200 border border-purple-700/50">
                                Q(t) → Q(t+1)
                            </span>
                        )}
                        {result.isTruncated && (
                            <span className="text-[11px] px-2 py-0.5 rounded bg-amber-950/70 text-amber-200 border border-amber-700/60">
                                {result.includedNames.length}/{result.totalInputCount} inputs shown (omitted: {result.truncatedNames.join(', ')})
                            </span>
                        )}
                    </div>
                    <button type="button" onClick={onClose} aria-label="Close" className="text-neutral-400 hover:text-white text-sm px-1.5 py-0.5 rounded cursor-pointer">✕</button>
                </div>

                <div className="flex-grow overflow-auto bg-[#161616] relative">
                    {!hasData ? (
                        <div className="flex flex-col items-center justify-center h-full text-neutral-500 text-xs">
                            <p>No inputs or state blocks on canvas.</p>
                        </div>
                    ) : (
                        <table className="w-full border-collapse text-xs font-mono">
                            <thead className="sticky top-0 z-10 shadow-md">
                                <tr>
                                    {inputHeaders.map((h, i) => (
                                        <th key={`h-in-${i}`} className="px-3 py-2 bg-[#233b48] text-neutral-200 text-left border-b border-neutral-700 border-r border-neutral-700 min-w-[76px]">
                                            {h}
                                        </th>
                                    ))}

                                    {stateHeaders.map((h, i) => (
                                        <th key={`h-st-${i}`} className="px-3 py-2 bg-[#4a3e23] text-neutral-200 text-left border-b border-neutral-700 border-r border-neutral-700 min-w-[88px]">
                                            {h}(t)
                                        </th>
                                    ))}

                                    <th className="w-[3px] bg-neutral-600 p-0"></th>

                                    {isSeq && stateHeaders.map((h, i) => (
                                        <th key={`h-nst-${i}`} className="px-3 py-2 bg-[#3c234a] text-neutral-200 text-left border-b border-neutral-700 border-r border-neutral-700 min-w-[96px]">
                                            {h}(t+1)
                                        </th>
                                    ))}

                                    {outputHeaders.map((h, i) => (
                                        <th key={`h-out-${i}`} className="px-3 py-2 bg-[#4a2323] text-neutral-200 text-left border-b border-neutral-700 border-r border-neutral-700 last:border-r-0 min-w-[76px]">
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {tableData.map((row, rIdx) => (
                                    <tr key={rIdx} className="hover:bg-neutral-800/70 transition-colors border-b border-neutral-800/80">
                                        {row.inputs.map((inp, cIdx) => (
                                            <td key={`in-${rIdx}-${cIdx}`} className={`px-3 py-1.5 border-r border-neutral-800 ${inp.value ? 'text-[#4ec9b0] font-bold bg-[#1a2b2b]' : 'text-neutral-500'}`}>
                                                {inp.value ? '1' : '0'}
                                            </td>
                                        ))}

                                        {row.states.map((st, cIdx) => (
                                            <td key={`st-${rIdx}-${cIdx}`} className={`px-3 py-1.5 border-r border-neutral-800 ${st.current ? 'text-[#e5c07b] font-bold bg-[#292619]' : 'text-neutral-500'}`}>
                                                {st.current ? '1' : '0'}
                                            </td>
                                        ))}

                                        <td className="bg-neutral-700/60"></td>

                                        {isSeq && row.states.map((st, cIdx) => (
                                            <td key={`nst-${rIdx}-${cIdx}`} className={`px-3 py-1.5 border-r border-neutral-800 ${st.next ? 'text-[#c678dd] font-bold bg-[#281b2e]' : 'text-neutral-500'}`}>
                                                {st.next ? '1' : '0'}
                                                {st.next !== st.current && <span className="ml-1.5 text-amber-400 text-[10px]">↻</span>}
                                            </td>
                                        ))}

                                        {row.outputs.map((out, cIdx) => {
                                            let displayVal = '0';
                                            let style = 'text-neutral-500';

                                            if (typeof out.value === 'boolean') {
                                                displayVal = out.value ? '1' : '0';
                                                if (out.value) style = 'text-[#f88] font-bold bg-[#2b1a1a]';
                                            } else {
                                                displayVal = String(Number(out.value).toFixed(2));
                                                style = 'text-[#4fc1ff]';
                                            }

                                            return (
                                                <td key={`out-${rIdx}-${cIdx}`} className={`px-3 py-1.5 border-r border-neutral-800 last:border-r-0 ${style}`}>
                                                    {displayVal}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                <div className="px-4 py-2.5 border-t border-neutral-800 bg-panel-bg flex justify-between items-center rounded-b-md">
                    <span className="text-neutral-500 text-[11px] font-mono">{tableData.length} rows</span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="bg-accent text-white px-4 py-1.5 rounded text-xs font-medium hover:opacity-90 cursor-pointer"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default TruthTableModal;
