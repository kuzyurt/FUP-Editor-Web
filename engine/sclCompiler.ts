import { NodeData, Connection, Variable } from '../core/types';
import { BLOCKS } from '../core/constants';
import { resolveBlockType } from '../core/typeSystem';

export const generateSCL = (nodes: NodeData[], connections: Connection[], variables: Variable[]): string => {
    try {
        if (nodes.length === 0) return "(* No Logic Defined - Add blocks to the canvas *)";

        const lines: string[] = [];
        const indent = "    ";
        const cleanName = (name: string) => `"${name.replace(/"/g, '')}"`;

        // === 1. HEADER: PROGRAM ===
        lines.push(`PROGRAM Main_Logic`);
        lines.push(`TITLE = 'OpenPLC Generated Logic'`);
        lines.push(`VERSION : 1.0`);
        lines.push(``);

        // === 2. VARIABLE DECLARATION ===
        const inputs: string[] = [];
        const outputs: string[] = [];
        const statics: string[] = [];

        variables.forEach(v => {
            const sanitized = cleanName(v.name);
            let decl = `${indent}${sanitized}`;
            if (v.address && v.address.trim().length > 0) {
                decl += ` AT ${v.address.trim()}`;
            }
            decl += ` : ${v.dataType};`;
            if (v.displayName) decl += ` // ${v.displayName}`;

            const addr = v.address?.toUpperCase() || "";
            if (addr.startsWith('%I')) inputs.push(decl);
            else if (addr.startsWith('%Q')) outputs.push(decl);
            else statics.push(decl);
        });

        if (inputs.length > 0) {
            lines.push(`VAR_INPUT`);
            lines.push(...inputs);
            lines.push(`END_VAR`);
        }
        if (outputs.length > 0) {
            lines.push(`VAR_OUTPUT`);
            lines.push(...outputs);
            lines.push(`END_VAR`);
        }

        lines.push(`VAR`);
        lines.push(...statics);

        // === Internal Node States (Type Inference) ===
        lines.push(``);
        lines.push(`${indent}// Internal Block States`);

        const getNodeType = (n: NodeData): string => {
            if (n.type === 'CALC' || n.type === 'INT_TO_REAL') return 'REAL';
            if (n.type === 'BOOL_TO_INT' || n.type === 'REAL_TO_INT') return 'INT';
            if (n.type === 'INT_TO_BOOL') return 'BOOL';

            if (['ADD', 'SUB', 'MUL', 'DIV'].includes(n.type)) {
                const res = resolveBlockType(n, variables, connections, nodes);
                if (res === 'INT') return 'INT';
                return 'REAL';
            }
            if (n.type === 'SEL') {
                const res = resolveBlockType(n, variables, connections, nodes);
                if (res === 'INT') return 'INT';
                if (res === 'REAL') return 'REAL';
                return 'BOOL';
            }
            if (['AND', 'OR', 'XOR', 'NAND', 'NOR', 'NOT', 'SR', 'RS', 'JK', 'TON', 'R_TRIG', 'GT', 'LT', 'EQ'].includes(n.type)) {
                return 'BOOL';
            }

            if (n.varName) {
                const v = variables.find(x => x.name === n.varName);
                if (v) return v.dataType;
            }
            return 'BOOL';
        };

        nodes.forEach(n => {
            if (n.type !== 'OUTPUT') {
                const type = getNodeType(n);
                lines.push(`${indent}stat_Node${n.id}_Out : ${type};`);
            }

            if (['TON', 'SR', 'RS', 'JK', 'R_TRIG', 'CALC'].includes(n.type)) {
                const fbType = n.type === 'JK' ? 'FB_JK' : n.type === 'CALC' ? 'FB_CALC' : n.type;
                lines.push(`${indent}inst_${n.type}_Node${n.id} : ${fbType};`);
            }
        });
        lines.push(`END_VAR`);

        lines.push(``);
        lines.push(`BEGIN`);

        // === 3. LOGIC GENERATION ===
        const getStatName = (id: number) => `stat_Node${id}_Out`;

        const getSource = (nodeId: number, pinIdx: number, requiredType?: 'INT' | 'REAL'): string => {
            const conn = connections.find(c => c.to === nodeId && c.inPort === pinIdx);
            if (!conn) {
                if (requiredType === 'REAL') return "0.0";
                if (requiredType === 'INT') return "0";
                return "FALSE";
            }
            const srcNode = nodes.find(n => n.id === conn.from);
            if (srcNode && ['INPUT', 'PUSH', 'SENSOR'].includes(srcNode.type) && srcNode.varName) {
                return cleanName(srcNode.varName);
            }
            return getStatName(conn.from);
        };

        const depGraph = new Map<number, number[]>();
        nodes.forEach(n => depGraph.set(n.id, []));
        connections.forEach(c => depGraph.get(c.to)?.push(c.from));

        const sorted: NodeData[] = [];
        const visited = new Set<number>();
        const visit = (id: number, stack: Set<number>) => {
            if (stack.has(id) || visited.has(id)) return;
            stack.add(id);
            depGraph.get(id)?.forEach(sid => visit(sid, stack));
            stack.delete(id);
            visited.add(id);
            const n = nodes.find(x => x.id === id);
            if (n) sorted.push(n);
        };
        nodes.forEach(n => visit(n.id, new Set()));

        sorted.forEach(n => {
            lines.push(`${indent}// Block: ${n.type} #${n.id}`);
            const outVar = getStatName(n.id);
            const resolvedType = resolveBlockType(n, variables, connections, nodes);
            const isReal = resolvedType === 'REAL' || (!resolvedType && ['ADD', 'SUB', 'MUL', 'DIV'].includes(n.type));
            const numType: 'INT' | 'REAL' = isReal ? 'REAL' : 'INT';

            switch (n.type) {
                case 'INPUT':
                case 'PUSH':
                case 'SENSOR':
                    if (n.varName) {
                        lines.push(`${indent}${outVar} := ${cleanName(n.varName)};`);
                    } else {
                        const fallback = n.type === 'INPUT' && n.lockedType === 'REAL'
                            ? '0.0'
                            : n.type === 'INPUT' && n.lockedType === 'INT'
                                ? '0'
                                : 'FALSE';
                        lines.push(`${indent}${outVar} := ${fallback};`);
                    }
                    break;

                case 'OUTPUT':
                    if (n.varName) {
                        const v = variables.find(x => x.name === n.varName);
                        const reqType = v?.dataType === 'REAL' ? 'REAL' : (v?.dataType === 'INT' || v?.dataType === 'DINT') ? 'INT' : undefined;
                        lines.push(`${indent}${cleanName(n.varName)} := ${getSource(n.id, 0, reqType)};`);
                    }
                    break;

                case 'AND':
                case 'OR':
                case 'XOR': {
                    const ins = n.customIn || BLOCKS[n.type].in;
                    const terms = Array.from({ length: ins }, (_, i) => getSource(n.id, i));
                    if (terms.length) lines.push(`${indent}${outVar} := ${terms.join(` ${n.type} `)};`);
                    break;
                }

                case 'NAND':
                case 'NOR': {
                    const op = n.type === 'NAND' ? 'AND' : 'OR';
                    const ins = n.customIn || BLOCKS[n.type].in;
                    const terms = Array.from({ length: ins }, (_, i) => getSource(n.id, i));
                    if (terms.length) lines.push(`${indent}${outVar} := NOT (${terms.join(` ${op} `)});`);
                    break;
                }

                case 'NOT':
                    lines.push(`${indent}${outVar} := NOT ${getSource(n.id, 0)};`);
                    break;

                case 'ADD':
                    lines.push(`${indent}${outVar} := ${getSource(n.id, 0, numType)} + ${getSource(n.id, 1, numType)};`);
                    break;
                case 'SUB':
                    lines.push(`${indent}${outVar} := ${getSource(n.id, 0, numType)} - ${getSource(n.id, 1, numType)};`);
                    break;
                case 'MUL':
                    lines.push(`${indent}${outVar} := ${getSource(n.id, 0, numType)} * ${getSource(n.id, 1, numType)};`);
                    break;
                case 'DIV':
                    lines.push(`${indent}${outVar} := ${getSource(n.id, 0, numType)} / ${getSource(n.id, 1, numType)};`);
                    break;

                case 'GT':
                    lines.push(`${indent}${outVar} := ${getSource(n.id, 0, numType)} > ${getSource(n.id, 1, numType)};`);
                    break;
                case 'LT':
                    lines.push(`${indent}${outVar} := ${getSource(n.id, 0, numType)} < ${getSource(n.id, 1, numType)};`);
                    break;
                case 'EQ': {
                    const eqType = resolvedType === 'REAL' ? 'REAL' : resolvedType === 'INT' ? 'INT' : undefined;
                    lines.push(`${indent}${outVar} := ${getSource(n.id, 0, eqType)} = ${getSource(n.id, 1, eqType)};`);
                    break;
                }

                case 'BOOL_TO_INT':
                    lines.push(`${indent}${outVar} := BOOL_TO_INT(${getSource(n.id, 0)});`);
                    break;
                case 'INT_TO_BOOL':
                    lines.push(`${indent}${outVar} := INT_TO_BOOL(${getSource(n.id, 0, 'INT')});`);
                    break;
                case 'INT_TO_REAL':
                    lines.push(`${indent}${outVar} := INT_TO_REAL(${getSource(n.id, 0, 'INT')});`);
                    break;
                case 'REAL_TO_INT':
                    lines.push(`${indent}${outVar} := REAL_TO_INT(${getSource(n.id, 0, 'REAL')});`);
                    break;

                case 'SEL': {
                    const selType = resolvedType === 'REAL' ? 'REAL' : resolvedType === 'INT' ? 'INT' : undefined;
                    lines.push(`${indent}${outVar} := SEL(G := ${getSource(n.id, 0)}, IN0 := ${getSource(n.id, 1, selType)}, IN1 := ${getSource(n.id, 2, selType)});`);
                    break;
                }

                case 'SR':
                    lines.push(`${indent}inst_SR_Node${n.id}(S1 := ${getSource(n.id, 0)}, R := ${getSource(n.id, 1)});`);
                    lines.push(`${indent}${outVar} := inst_SR_Node${n.id}.Q1;`);
                    break;
                case 'RS':
                    lines.push(`${indent}inst_RS_Node${n.id}(S := ${getSource(n.id, 0)}, R1 := ${getSource(n.id, 1)});`);
                    lines.push(`${indent}${outVar} := inst_RS_Node${n.id}.Q1;`);
                    break;
                case 'TON':
                    lines.push(`${indent}inst_TON_Node${n.id}(IN := ${getSource(n.id, 0)}, PT := T#${n.props?.preset || 2000}ms);`);
                    lines.push(`${indent}${outVar} := inst_TON_Node${n.id}.Q;`);
                    break;
                case 'R_TRIG':
                    lines.push(`${indent}inst_R_TRIG_Node${n.id}(CLK := ${getSource(n.id, 0)});`);
                    lines.push(`${indent}${outVar} := inst_R_TRIG_Node${n.id}.Q;`);
                    break;
                case 'JK':
                    lines.push(`${indent}inst_JK_Node${n.id}(J := ${getSource(n.id, 0)}, K := ${getSource(n.id, 1)}, CLK := ${getSource(n.id, 2)});`);
                    lines.push(`${indent}${outVar} := inst_JK_Node${n.id}.Q;`);
                    break;
                case 'CALC': {
                    const calcPins = [
                        'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9',
                        'OP_ADD', 'OP_SUB', 'OP_MUL', 'OP_DIV', 'OP_EQ', 'CLR', 'DOT'
                    ];
                    const args = calcPins.map((pin, idx) => `${pin} := ${getSource(n.id, idx)}`);
                    lines.push(`${indent}inst_CALC_Node${n.id}(${args.join(', ')});`);
                    lines.push(`${indent}${outVar} := inst_CALC_Node${n.id}.OUT;`);
                    break;
                }
            }
            lines.push(``);
        });

        lines.push(`END_PROGRAM`);

        if (nodes.some(n => n.type === 'JK')) {
            lines.push(`
FUNCTION_BLOCK FB_JK
    VAR_INPUT J : BOOL; K : BOOL; CLK : BOOL; END_VAR
    VAR_OUTPUT Q : BOOL; END_VAR
    VAR lastClk : BOOL; END_VAR
BEGIN
    IF CLK AND NOT lastClk THEN
        IF J AND K THEN Q := NOT Q;
        ELSIF J AND NOT K THEN Q := TRUE;
        ELSIF NOT J AND K THEN Q := FALSE;
        END_IF;
    END_IF;
    lastClk := CLK;
END_FUNCTION_BLOCK`);
        }

        if (nodes.some(n => n.type === 'CALC')) {
            lines.push(`
FUNCTION_BLOCK FB_CALC
    VAR_INPUT
        D0 : BOOL; D1 : BOOL; D2 : BOOL; D3 : BOOL; D4 : BOOL;
        D5 : BOOL; D6 : BOOL; D7 : BOOL; D8 : BOOL; D9 : BOOL;
        OP_ADD : BOOL; OP_SUB : BOOL; OP_MUL : BOOL; OP_DIV : BOOL;
        OP_EQ : BOOL; CLR : BOOL; DOT : BOOL;
    END_VAR
    VAR_OUTPUT OUT : REAL; END_VAR
    VAR
        acc : REAL := 0.0;
        val : REAL := 0.0;
        op : INT := 0;
        newEntry : BOOL := TRUE;
        dec : BOOL := FALSE;
        decPos : REAL := 0.1;
        inArr : ARRAY[0..16] OF BOOL;
        prevArr : ARRAY[0..16] OF BOOL;
        i : INT;
        opIdx : INT;
    END_VAR
BEGIN
    inArr[0] := D0; inArr[1] := D1; inArr[2] := D2; inArr[3] := D3; inArr[4] := D4;
    inArr[5] := D5; inArr[6] := D6; inArr[7] := D7; inArr[8] := D8; inArr[9] := D9;
    inArr[10] := OP_ADD; inArr[11] := OP_SUB; inArr[12] := OP_MUL; inArr[13] := OP_DIV;
    inArr[14] := OP_EQ; inArr[15] := CLR; inArr[16] := DOT;

    IF inArr[16] AND NOT prevArr[16] THEN
        dec := TRUE; decPos := 0.1;
        IF newEntry THEN val := 0.0; newEntry := FALSE; END_IF;
    END_IF;

    FOR i := 0 TO 9 DO
        IF inArr[i] AND NOT prevArr[i] THEN
            IF newEntry THEN
                val := INT_TO_REAL(i); newEntry := FALSE; dec := FALSE;
            ELSIF dec THEN
                val := val + INT_TO_REAL(i) * decPos; decPos := decPos * 0.1;
            ELSE
                val := val * 10.0 + INT_TO_REAL(i);
            END_IF;
        END_IF;
    END_FOR;

    FOR opIdx := 1 TO 4 DO
        i := 9 + opIdx;
        IF inArr[i] AND NOT prevArr[i] THEN
            IF op <> 0 AND NOT newEntry THEN
                CASE op OF
                    1: acc := acc + val;
                    2: acc := acc - val;
                    3: acc := acc * val;
                    4: IF val <> 0.0 THEN acc := acc / val; END_IF;
                END_CASE;
                val := acc;
            ELSE
                acc := val;
            END_IF;
            op := opIdx; newEntry := TRUE; dec := FALSE;
        END_IF;
    END_FOR;

    IF inArr[14] AND NOT prevArr[14] AND op <> 0 THEN
        CASE op OF
            1: val := acc + val;
            2: val := acc - val;
            3: val := acc * val;
            4: IF val <> 0.0 THEN val := acc / val; END_IF;
        END_CASE;
        acc := val; op := 0; newEntry := TRUE; dec := FALSE;
    END_IF;

    IF inArr[15] AND NOT prevArr[15] THEN
        val := 0.0; acc := 0.0; op := 0; newEntry := TRUE; dec := FALSE;
    END_IF;

    FOR i := 0 TO 16 DO
        prevArr[i] := inArr[i];
    END_FOR;
    OUT := val;
END_FUNCTION_BLOCK`);
        }

        return lines.join('\n');
    } catch (e: any) {
        return `(* Error: ${e.message} *)`;
    }
};
