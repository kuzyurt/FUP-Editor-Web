import React from 'react';

export interface ContextMenuItem {
    label?: string;
    colorHex?: string;
    onClick?: () => void;
    type?: 'action' | 'separator' | 'custom';
    customRender?: () => React.ReactNode;
}

interface ContextMenuProps {
    x: number;
    y: number;
    title: string;
    items: ContextMenuItem[];
    onClose: () => void;
}

const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, title, items, onClose }) => {
    const clampedX = Math.max(8, Math.min(x, window.innerWidth - 184));
    const clampedY = Math.max(8, Math.min(y, window.innerHeight - 260));

    return (
        <div
            className="fixed z-50 min-w-[168px] bg-panel-bg border border-neutral-600 shadow-2xl rounded py-1 max-h-[60vh] overflow-y-auto"
            style={{ left: clampedX, top: clampedY }}
        >
            <div className="px-3 py-1 text-[11px] font-semibold tracking-wider text-neutral-400 border-b border-neutral-700 mb-1 sticky top-0 bg-panel-bg z-10">
                {title}
            </div>
            {items.map((item, idx) => {
                if (item.type === 'separator') {
                    return <hr key={idx} className="border-neutral-700 my-1" />;
                }
                if (item.type === 'custom' && item.customRender) {
                    return <div key={idx} className="px-3 py-1">{item.customRender()}</div>;
                }
                return (
                    <button
                        type="button"
                        key={idx}
                        className="w-full text-left px-3 py-1.5 text-xs text-neutral-200 cursor-pointer hover:bg-accent hover:text-white flex items-center gap-2 transition-colors"
                        onClick={() => {
                            if (item.onClick) item.onClick();
                            onClose();
                        }}
                    >
                        {item.colorHex !== undefined && (
                            <span
                                className="w-3 h-3 border border-neutral-500 rounded-full shrink-0"
                                style={{ backgroundColor: item.colorHex || '#444' }}
                            />
                        )}
                        <span>{item.label}</span>
                    </button>
                );
            })}
        </div>
    );
};

export default ContextMenu;
