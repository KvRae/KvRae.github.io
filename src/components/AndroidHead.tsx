/**
 * Simplified Android robot head.
 * The Android robot is reproduced or modified from work created and shared by Google and used
 * according to terms described in the Creative Commons 3.0 Attribution License.
 */
export default function AndroidHead({ className = "h-8 w-8" }: { className?: string }) {
    return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden>
            <g stroke="#3DDC84" strokeWidth="7" strokeLinecap="round">
                <line x1="38" y1="34" x2="26" y2="14" />
                <line x1="82" y1="34" x2="94" y2="14" />
            </g>
            {/* Head dome */}
            <path d="M12 92 A48 48 0 0 1 108 92 Z" fill="#3DDC84" />
            {/* Eyes */}
            <circle cx="40" cy="68" r="6.5" fill="#0e0e10" />
            <circle cx="80" cy="68" r="6.5" fill="#0e0e10" />
        </svg>
    );
}
