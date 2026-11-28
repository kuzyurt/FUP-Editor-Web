import { NodeData, Connection, Variable } from '../core/types';
import { BLOCKS } from '../core/constants';
import { resolveBlockType } from '../core/typeSystem';

export interface TruthTableRow {
    inputs: { name: string; value: boolean }[];
    states: { name: string; current: boolean; next: boolean }[];
    outputs: { name: string; value: boolean | number }[];
    isSequential: boolean;
}

export interface TruthTableResult {
    rows: TruthTableRow[];
    totalInputCount: number;
    includedNames: string[];
    truncatedNames: string[];
    isTruncated: boolean;
}

const STATE_TYPES = new Set(['JK', 'SR', 'RS', 'R_TRIG']);
const SOURCE_TYPES = new Set(['INPUT', 'PUSH', 'SENSOR']);
const MAX_VARS = 8;

const getNodeName = (n: NodeData) => {
    if (n.varName) return n.varName;
    if (n.customLabel) return n.customLabel;
    if (n.type === 'OUTPUT') return `OUT ${n.id}`;
    return `${n.type} ${n.id}`;
};

const propagateWires = (nodes: NodeData[], connections: Connection[]) => {
    nodes.forEach(n => {
        if (!SOURCE_TYPES.has(n.type)) n.inputs.fill(0);
    });
    connections.forEach(c => {
        const src = nodes.find(n => n.id === c.from);
        const dst = nodes.find(n => n.id === c.to);
        if (src && dst && dst.inputs) {
            dst.inputs[c.inPort] = src.state;
        }
    });
};

const evaluateCombinationalPass = (
    nodes: NodeData[],
    connections: Connection[],
    variables: Variable[]
) => {
    nodes.forEach(n => {
        if (SOURCE_TYPES.has(n.type) || STATE_TYPES.has(n.type) || n.type === 'OUTPUT') return;

        const conf = BLOCKS[n.type];
        if (!conf) return;
        const limit = n.customIn || conf.in;
        const rawArgs = n.inputs.slice(0, limit);
        const boolArgs = rawArgs.map(v => !!v);
        const isInt = resolveBlockType(n, variables, connections, nodes) === 'INT';

        switch (n.type) {
            case 'AND': n.state = boolArgs.every(Boolean); break;
            case 'OR': n.state = boolArgs.some(Boolean); break;
            case 'NAND': n.state = !boolArgs.every(Boolean); break;
            case 'NOR': n.state = !boolArgs.some(Boolean); break;
            case 'XOR': n.state = (boolArgs.filter(Boolean).length % 2) === 1; break;
            case 'NOT': n.state = !boolArgs[0]; break;
            case 'ADD':
                n.state = Number(rawArgs[0] || 0) + Number(rawArgs[1] || 0);
                if (isInt) n.state = Math.floor(n.state);
                break;
            case 'SUB':
                n.state = Number(rawArgs[0] || 0) - Number(rawArgs[1] || 0);
                if (isInt) n.state = Math.floor(n.state);
                break;
            case 'MUL':
                n.state = Number(rawArgs[0] || 0) * Number(rawArgs[1] || 0);
                if (isInt) n.state = Math.floor(n.state);
                break;
            case 'DIV': {
                const denom = Number(rawArgs[1] || 0);
                n.state = denom === 0 ? 0 : Number(rawArgs[0] || 0) / denom;
                if (isInt) n.state = Math.floor(n.state);
                break;
            }
            case 'GT': n.state = Number(rawArgs[0] || 0) > Number(rawArgs[1] || 0); break;
            case 'LT': n.state = Number(rawArgs[0] || 0) < Number(rawArgs[1] || 0); break;
            case 'EQ': n.state = Number(rawArgs[0] || 0) === Number(rawArgs[1] || 0); break;
            case 'BOOL_TO_INT': n.state = boolArgs[0] ? 1 : 0; break;
            case 'INT_TO_BOOL': n.state = Number(rawArgs[0]) !== 0; break;
            case 'INT_TO_REAL': n.state = Number(rawArgs[0]); break;
            case 'REAL_TO_INT': n.state = Math.round(Number(rawArgs[0])); break;
            case 'SEL': n.state = boolArgs[0] ? (rawArgs[2] || 0) : (rawArgs[1] || 0); break;
            case 'TON': n.state = false; break;
        }
    });

    propagateWires(nodes, connections);

    nodes.filter(n => n.type === 'OUTPUT').forEach(n => {
        n.state = n.inputs[0] !== undefined ? n.inputs[0] : false;
        if (n.varName) {
            const v = variables.find(x => x.name === n.varName);
            if (v) v.value = n.state;
        }
    });
};

const evaluateSequentialTransition = (nodes: NodeData[]) => {
    nodes.forEach(n => {
        if (!STATE_TYPES.has(n.type)) return;
        const boolArgs = n.inputs.map(v => !!v);
        switch (n.type) {
            case 'SR':
                if (boolArgs[0]) n.state = true;
                else if (boolArgs[1]) n.state = false;
                break;
            case 'RS':
                if (boolArgs[1]) n.state = false;
                else if (boolArgs[0]) n.state = true;
                break;
            case 'R_TRIG':
                n.state = boolArgs[0] && !n.prevClk;
                n.prevClk = boolArgs[0];
                break;
            case 'JK': {
                const [j, k, clk] = boolArgs;
                if (clk && !n.prevClk) {
                    if (j && k) n.state = !n.state;
                    else if (j && !k) n.state = true;
                    else if (!j && k) n.state = false;
                }
                n.prevClk = clk;
                break;
            }
        }
    });
};

export const generateTruthTableData = (
    originalNodes: NodeData[],
    originalConnections: Connection[],
    originalVariables: Variable[]
): TruthTableResult => {
    const inputNodes = originalNodes
        .filter(n => SOURCE_TYPES.has(n.type))
        .sort((a, b) => getNodeName(a).localeCompare(getNodeName(b)));

    const outputNodes = originalNodes
        .filter(n => n.type === 'OUTPUT')
        .sort((a, b) => getNodeName(a).localeCompare(getNodeName(b)));

    const stateNodes = originalNodes
        .filter(n => STATE_TYPES.has(n.type))
        .sort((a, b) => getNodeName(a).localeCompare(getNodeName(b)));

    if (inputNodes.length === 0 && stateNodes.length === 0) {
        return { rows: [], totalInputCount: 0, includedNames: [], truncatedNames: [], isTruncated: false };
    }

    const allInputVariables = [...inputNodes, ...stateNodes];
    const processableVars = allInputVariables.slice(0, MAX_VARS);
    const truncatedVars = allInputVariables.slice(MAX_VARS);
    const permutations = 1 << processableVars.length;
    const rows: TruthTableRow[] = [];

    for (let i = 0; i < permutations; i++) {
        const nodesCopy: NodeData[] = JSON.parse(JSON.stringify(originalNodes));
        const connectionsCopy: Connection[] = JSON.parse(JSON.stringify(originalConnections));
        const variablesCopy: Variable[] = JSON.parse(JSON.stringify(originalVariables));

        // Reset untruncated inputs to false/0 so omitted variables start in a deterministic state
        truncatedVars.forEach(tNode => {
            const cloned = nodesCopy.find(n => n.id === tNode.id);
            if (cloned) {
                cloned.state = false;
                if (cloned.varName) {
                    const clonedVar = variablesCopy.find(v => v.name === cloned.varName);
                    if (clonedVar) clonedVar.value = false;
                }
            }
        });

        const currentInputs: { name: string; value: boolean }[] = [];
        const currentStates: { name: string; current: boolean; next: boolean }[] = [];

        processableVars.forEach((pNode, bitIndex) => {
            const bit = (i >> (processableVars.length - 1 - bitIndex)) & 1;
            const isHigh = bit === 1;

            const clonedNode = nodesCopy.find(n => n.id === pNode.id);
            if (clonedNode) {
                clonedNode.state = isHigh;

                if (SOURCE_TYPES.has(clonedNode.type)) {
                    if (clonedNode.varName) {
                        const clonedVar = variablesCopy.find(v => v.name === clonedNode.varName);
                        if (clonedVar) clonedVar.value = isHigh;
                    }
                    currentInputs.push({ name: getNodeName(pNode), value: isHigh });
                } else {
                    currentStates.push({ name: getNodeName(pNode), current: isHigh, next: false });
                    // Model CLK=0 -> CLK=1 rising edge only after combinational logic has settled
                    clonedNode.prevClk = false;
                }
            }
        });

        const settlePasses = Math.max(4, nodesCopy.length + 1);

        // 1. Propagate external inputs and Q(t) through all combinational logic before sampling sequential blocks
        propagateWires(nodesCopy, connectionsCopy);
        for (let step = 0; step < settlePasses; step++) {
            evaluateCombinationalPass(nodesCopy, connectionsCopy, variablesCopy);
        }

        // 2. Evaluate sequential state transition (JK, SR, RS, R_TRIG) using settled J/K/S/R/CLK
        if (stateNodes.length > 0) {
            evaluateSequentialTransition(nodesCopy);
            // 3. Propagate Q(t+1) to downstream combinational logic and outputs
            propagateWires(nodesCopy, connectionsCopy);
            for (let step = 0; step < settlePasses; step++) {
                evaluateCombinationalPass(nodesCopy, connectionsCopy, variablesCopy);
            }
        }

        const outputs: { name: string; value: boolean | number }[] = [];
        outputNodes.forEach(outNode => {
            const clonedOut = nodesCopy.find(n => n.id === outNode.id);
            if (clonedOut) outputs.push({ name: getNodeName(outNode), value: clonedOut.state });
        });

        currentStates.forEach(stateItem => {
            const originalNode = stateNodes.find(n => getNodeName(n) === stateItem.name);
            const processedNode = nodesCopy.find(n => n.id === originalNode?.id);
            if (processedNode) stateItem.next = Boolean(processedNode.state);
        });

        rows.push({
            inputs: currentInputs,
            states: currentStates,
            outputs,
            isSequential: stateNodes.length > 0
        });
    }

    return {
        rows,
        totalInputCount: allInputVariables.length,
        includedNames: processableVars.map(getNodeName),
        truncatedNames: truncatedVars.map(getNodeName),
        isTruncated: truncatedVars.length > 0
    };
};
