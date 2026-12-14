import { useEffect, useState } from 'react';

export function useBatteryGuard(enabled) {
    const [status, setStatus] = useState({
        supported: false,
        charging: true,
        level: 1,
    });

    useEffect(() => {
        if (!navigator.getBattery) return undefined;

        let batteryRef = null;
        let mounted = true;

        const syncStatus = () => {
            if (!mounted || !batteryRef) return;
            setStatus({
                supported: true,
                charging: batteryRef.charging,
                level: batteryRef.level,
            });
        };

        navigator.getBattery().then((battery) => {
            if (!mounted) return;
            batteryRef = battery;
            syncStatus();
            battery.addEventListener('chargingchange', syncStatus);
            battery.addEventListener('levelchange', syncStatus);
        }).catch(() => { });

        return () => {
            mounted = false;
            if (batteryRef) {
                batteryRef.removeEventListener('chargingchange', syncStatus);
                batteryRef.removeEventListener('levelchange', syncStatus);
            }
        };
    }, []);

    const isPowerSaving = Boolean(enabled && status.supported && !status.charging && status.level <= 0.2);

    return {
        ...status,
        isPowerSaving,
    };
}