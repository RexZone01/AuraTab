import React, { useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';

const SEARCH_ENGINES = {
    google: {
        label: 'Google',
        placeholder: 'Telusuri dengan Google...',
        buildUrl: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
    },
    duckduckgo: {
        label: 'DuckDuckGo',
        placeholder: 'Telusuri secara privat...',
        buildUrl: (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}`,
    },
    bing: {
        label: 'Bing',
        placeholder: 'Telusuri dengan Bing...',
        buildUrl: (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}`,
    },
    youtube: {
        label: 'YouTube',
        placeholder: 'Cari video di YouTube...',
        buildUrl: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
    },
};

export default function SearchBar({ engineKey, onChangeEngine }) {
    const [query, setQuery] = useState('');
    const [menuOpen, setMenuOpen] = useState(false);

    const activeEngine = SEARCH_ENGINES[engineKey] || SEARCH_ENGINES.google;

    const handleSubmit = (e) => {
        e.preventDefault();
        const trimmed = query.trim();
        if (!trimmed) return;
        window.location.href = activeEngine.buildUrl(trimmed);
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="relative mt-7 w-full max-w-md sm:max-w-lg px-4"
        >
            <div className="flex items-center rounded-full border border-white/15 bg-zinc-950/55 px-2.5 py-1.5 shadow-xl backdrop-blur-md transition focus-within:border-(--accent-color)/70 focus-within:bg-zinc-950/75">
                {/* Pemilih Mesin Pencari */}
                <div className="relative">
                    <button
                        type="button"
                        onClick={() => setMenuOpen((prev) => !prev)}
                        className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/15 transition"
                    >
                        <span>{activeEngine.label}</span>
                        <ChevronDown className="h-3 w-3 text-zinc-400" />
                    </button>

                    {menuOpen && (
                        <div className="absolute left-0 mt-2 w-36 overflow-hidden rounded-xl border border-white/15 bg-zinc-950/90 py-1 shadow-2xl backdrop-blur-xl z-20">
                            {Object.entries(SEARCH_ENGINES).map(([key, engine]) => (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => {
                                        onChangeEngine(key);
                                        setMenuOpen(false);
                                    }}
                                    className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-xs transition ${key === engineKey
                                            ? 'bg-white/15 font-semibold text-(--accent-color)'
                                            : 'text-zinc-300 hover:bg-white/10'
                                        }`}
                                >
                                    <span>{engine.label}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Input Pencarian */}
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={activeEngine.placeholder}
                    aria-label="Kolom pencarian web"
                    className="min-w-0 flex-1 bg-transparent px-3 text-sm text-white placeholder-zinc-400 outline-none"
                />

                <button
                    type="submit"
                    aria-label="Cari"
                    className="rounded-full p-2 text-zinc-300 hover:bg-white/10 hover:text-(--accent-color) transition"
                >
                    <Search className="h-4 w-4" />
                </button>
            </div>
        </form>
    );
}