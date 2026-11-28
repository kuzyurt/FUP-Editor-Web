import { AppState } from '../core/types';
import simpleLatch from './simple_latch.json';
import blinkingLight from './blinking_light.json';
import realSum from './real_sum.json';
import customDemo from './custom_demo.json';
import stateMachine from './state_machine.json';

export const EXAMPLE_OPTIONS = [
    { key: 'simple_latch', label: 'Simple Latch' },
    { key: 'blinking_light', label: 'Blinking Light (Timer)' },
    { key: 'real_sum', label: 'Calculator (Real)' },
    { key: 'custom_demo', label: 'Custom Sensor Demo' },
    { key: 'state_machine', label: 'Sequential State Machine (F0/F1)' }
];

export const EXAMPLES: Record<string, AppState> = {
    simple_latch: simpleLatch as AppState,
    blinking_light: blinkingLight as AppState,
    real_sum: realSum as AppState,
    custom_demo: customDemo as AppState,
    state_machine: stateMachine as AppState
};
