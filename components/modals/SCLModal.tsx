import React, { useState } from 'react';

interface SCLModalProps {
    code: string;
    onClose: () => void;
}

const SCLModal: React.FC<SCLModalProps> = ({ code, onClose }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            setCopied(false);
        }
    };

    const handleDownload = () => {
        const blob = new Blob([code], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = "logic.scl";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    return (
        <div className="fixed inset-0 bg-black/75 flex justify-center items-center z-[2000] p-4 backdrop-blur-xs">
            <div className="bg-bg-dark border border-border-col rounded-md shadow-2xl w-full max-w-3xl flex flex-col h-[80vh]">
                <div className="flex justify-between items-center px-4 py-2.5 border-b border-neutral-800 bg-panel-bg rounded-t-md">
                    <h3 className="text-neutral-200 font-semibold text-xs tracking-wider uppercase">SCL (IEC 61131-3)</h3>
                    <button type="button" onClick={onClose} aria-label="Close" className="text-neutral-400 hover:text-white text-sm px-1.5 py-0.5 rounded">✕</button>
                </div>

                <div className="flex-grow overflow-auto relative bg-[#161616]">
                    <pre className="text-[#d4d4d4] font-mono text-xs p-4 m-0 leading-5 whitespace-pre-wrap select-text">
                        {code}
                    </pre>
                </div>

                <div className="px-4 py-2.5 border-t border-neutral-800 bg-panel-bg flex gap-2 justify-end rounded-b-md">
                    <button
                        type="button"
                        onClick={handleCopy}
                        className="bg-neutral-700 text-neutral-100 px-3 py-1.5 rounded text-xs font-medium hover:bg-neutral-600 transition-colors cursor-pointer"
                    >
                        {copied ? 'Copied' : 'Copy'}
                    </button>
                    <button
                        type="button"
                        onClick={handleDownload}
                        className="bg-accent text-white px-3 py-1.5 rounded text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
                    >
                        Download .scl
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="border border-neutral-600 text-neutral-300 px-3 py-1.5 rounded text-xs hover:text-white hover:border-neutral-400 transition-colors cursor-pointer"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SCLModal;
