import React from 'react';

interface SidebarProps {
    onDragStart: (e: React.DragEvent, type: string) => void;
}

interface PaletteDef {
    type: string;
    label: string;
    hint: string;
}

const IO_BLOCKS: PaletteDef[] = [
    { type: 'INPUT', label: 'Switch', hint: 'Toggle input' },
    { type: 'PUSH', label: 'Button', hint: 'Momentary push button' },
    { type: 'SENSOR', label: 'Sensor', hint: 'Boolean sensor' },
    { type: 'OUTPUT', label: 'Output', hint: 'Output coil / display' },
];

const GATE_BLOCKS: PaletteDef[] = [
    { type: 'AND', label: 'AND', hint: 'Logical AND' },
    { type: 'OR', label: 'OR', hint: 'Logical OR' },
    { type: 'NOT', label: 'NOT', hint: 'Logical NOT' },
    { type: 'NAND', label: 'NAND', hint: 'Logical NAND' },
    { type: 'NOR', label: 'NOR', hint: 'Logical NOR' },
    { type: 'XOR', label: 'XOR', hint: 'Logical XOR' },
];

const MATH_BLOCKS: PaletteDef[] = [
    { type: 'ADD', label: 'ADD +', hint: 'Addition' },
    { type: 'SUB', label: 'SUB −', hint: 'Subtraction' },
    { type: 'MUL', label: 'MUL ×', hint: 'Multiplication' },
    { type: 'DIV', label: 'DIV ÷', hint: 'Division' },
    { type: 'GT', label: 'GT >', hint: 'Greater than' },
    { type: 'LT', label: 'LT <', hint: 'Less than' },
    { type: 'EQ', label: 'EQ =', hint: 'Equal' },
];

const CONV_BLOCKS: PaletteDef[] = [
    { type: 'BOOL_TO_INT', label: 'BOOL→INT', hint: 'Convert BOOL to INT' },
    { type: 'INT_TO_BOOL', label: 'INT→BOOL', hint: 'Convert INT to BOOL' },
    { type: 'INT_TO_REAL', label: 'INT→REAL', hint: 'Convert INT to REAL' },
    { type: 'REAL_TO_INT', label: 'REAL→INT', hint: 'Convert REAL to INT' },
];

const ADV_BLOCKS: PaletteDef[] = [
    { type: 'SR', label: 'SR', hint: 'Set-dominant latch' },
    { type: 'RS', label: 'RS', hint: 'Reset-dominant latch' },
    { type: 'JK', label: 'JK', hint: 'JK flip-flop' },
    { type: 'TON', label: 'TON', hint: 'On-delay timer' },
    { type: 'R_TRIG', label: 'R_TRIG', hint: 'Rising-edge trigger' },
    { type: 'SEL', label: 'SEL', hint: '2:1 multiplexer' },
    { type: 'CALC', label: 'CALC', hint: 'Calculator block' },
];

const Sidebar: React.FC<SidebarProps> = ({ onDragStart }) => {
    const Section = ({ title, items, cols = 2 }: { title: string; items: PaletteDef[]; cols?: 1 | 2 }) => (
        <div className="mb-1.5 last:mb-0">
            <div className="text-neutral-500 text-[10px] font-semibold uppercase tracking-wider mb-0.5 px-0.5 leading-tight">
                {title}
            </div>
            <div className={`grid gap-1 ${cols === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {items.map(item => (
                    <div
                        key={item.type}
                        title={item.hint}
                        draggable
                        onDragStart={(e) => onDragStart(e, item.type)}
                        className="bg-neutral-800/90 border border-neutral-700/80 px-1.5 py-[3px] rounded text-[11px] font-medium text-neutral-200 cursor-grab active:cursor-grabbing hover:border-accent hover:bg-neutral-700/80 transition-colors truncate text-center leading-tight"
                    >
                        {item.label}
                    </div>
                ))}
            </div>
        </div>
    );

    return (
        <aside id="sidebar" className="w-[196px] bg-panel-bg border-r border-border-col p-2 flex flex-col z-10 overflow-y-auto shrink-0">
            <Section title="I/O" items={IO_BLOCKS} />
            <Section title="Logic" items={GATE_BLOCKS} />
            <Section title="Math" items={MATH_BLOCKS} />
            <Section title="Convert" items={CONV_BLOCKS} />
            <Section title="Blocks" items={ADV_BLOCKS} />
        </aside>
    );
};

export default Sidebar;
