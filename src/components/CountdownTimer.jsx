import { useEffect, useState } from "react";

export default function CountdownTimer({ targetDate, size = "normal" }) {
    const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());

    function calculateTimeLeft() {
        const difference = +new Date(targetDate) - +new Date();
        let timeLeft = {};

        if (difference > 0) {
            timeLeft = {
                days: Math.floor(difference / (1000 * 60 * 60 * 24)),
                hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
                minutes: Math.floor((difference / 1000 / 60) % 60),
                seconds: Math.floor((difference / 1000) % 60),
            };
        }

        return timeLeft;
    }

    useEffect(() => {
        // Update immediately
        setTimeLeft(calculateTimeLeft());

        const timer = setInterval(() => {
            setTimeLeft(calculateTimeLeft());
        }, 1000);

        return () => clearInterval(timer);
    }, [targetDate]);

    const timerComponents = [];
    const intervals = ["days", "hours", "minutes", "seconds"];

    const numberSize = size === "large" ? "text-5xl md:text-6xl" : "text-3xl";
    const labelSize = size === "large" ? "text-sm md:text-base" : "text-xs";
    const gap = size === "large" ? "mx-4" : "mx-2";

    intervals.forEach((interval) => {
        if (!timeLeft[interval] && interval !== "seconds" && timerComponents.length === 0) {
            return;
        }

        if (timeLeft[interval] === undefined) return;

        timerComponents.push(
            <div key={interval} className={`flex flex-col items-center ${gap}`}>
                <span className={`${numberSize} font-bold font-mono text-cyan-300`}>
                    {timeLeft[interval].toString().padStart(2, '0')}
                </span>
                <span className={`${labelSize} uppercase text-white/50 tracking-wider`}>
                    {interval}
                </span>
            </div>
        );
    });

    if (timerComponents.length === 0) {
        return (
            <div className="text-center py-4">
                <span className={`font-bold text-emerald-400 animate-pulse ${size === "large" ? "text-3xl" : "text-xl"}`}>
                    🎁 It's Time! 🎁
                </span>
            </div>
        );
    }

    return (
        <div className={`flex justify-center items-center ${size === "large" ? "py-8" : "py-4"} bg-black/20 rounded-xl border border-white/5 backdrop-blur-sm`}>
            {timerComponents}
        </div>
    );
}
