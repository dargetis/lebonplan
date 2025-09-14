'use client'

import { Sun, Moon } from "lucide-react"
import { useEffect, useState } from "react"

const ThemeToggle = () => {

    const [isDark, setIsDark] = useState(false);

    useEffect(() => {
        const saved = localStorage.getItem('theme');
        const system = window.matchMedia('prefers-color-scheme: dark').matches;
        const theme = saved || (system ? 'lebonplan-dark' : 'lebonplan-light');
        document.documentElement.setAttribute('data-theme', theme);
        setIsDark(theme === 'lebonplan-dark');
    }, [])

    const toggleTheme = () => {
        const newTheme = isDark ? 'lebonplan-light' : 'lebonplan-dark';
        localStorage.setItem('theme', newTheme);
        document.documentElement.setAttribute('data-theme', newTheme);
        setIsDark(!isDark);
    }

    return (
        <button onClick={toggleTheme} className="btn btn-ghost btn-circle" >
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
        </button>
    )
}

export default ThemeToggle

