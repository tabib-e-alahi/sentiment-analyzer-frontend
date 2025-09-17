// src/App.jsx

import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid, ReferenceLine } from 'recharts';
import { SparklesIcon, CpuChipIcon, AcademicCapIcon, ChartBarIcon } from '@heroicons/react/24/solid';
import useAxiosPublic from "./hooks/useAxiosPublic"; // Using your custom hook

// Helper to create a skeleton loader for the sentiment/confidence card
const SkeletonResultCard = () => (
    <div className="mt-12 animate-pulse grid grid-cols-1 lg:grid-cols-5 gap-8">
        <div className="lg:col-span-2 bg-white shadow-xl border rounded-xl p-6 flex flex-col items-center text-center">
             <div className="h-6 bg-gray-200 rounded w-1/2 mb-10"></div>
             <div className="h-40 w-40 bg-gray-200 rounded-full"></div>
        </div>
        <div className="lg:col-span-3 bg-white shadow-xl border rounded-xl p-6">
            <div className="h-6 bg-gray-200 rounded w-1/3 mb-6"></div>
            <div className="space-y-4">
                <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                <div className="h-10 bg-gray-200 rounded w-full"></div>
            </div>
        </div>
    </div>
);


// Component for highlighted text
const HighlightedText = ({ explanation }) => {
    if (!explanation || explanation.length === 0) return null;
    const scores = explanation.map(item => Math.abs(item[1]));
    const maxScore = Math.max(...scores);
    return (
        <p className="text-lg leading-loose">
            {explanation.map(([word, score], index) => {
                const opacity = maxScore > 0 ? Math.abs(score) / maxScore : 0;
                const color = score > 0
                    ? `rgba(54, 211, 153, ${opacity * 0.6 + 0.2})`
                    : `rgba(248, 114, 114, ${opacity * 0.6 + 0.2})`;
                return (
                    <span key={index} style={{ backgroundColor: color }} className="px-1.5 py-0.5 rounded-md mx-[2px] cursor-pointer" title={`Contribution: ${(score * 100).toFixed(1)}%`}>
                        {word}
                    </span>
                );
            })}
        </p>
    );
};

// Bar chart component
const ExplanationChart = ({ explanation }) => {
    const chartData = explanation.map(([word, score]) => {
        const scoreValue = parseFloat(score.toFixed(4));
        return {
            word: word,
            Positive: scoreValue > 0 ? scoreValue : 0,
            Negative: scoreValue < 0 ? scoreValue : 0,
        };
    });
    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            const positiveEntry = payload.find(p => p.dataKey === 'Positive');
            const negativeEntry = payload.find(p => p.dataKey === 'Negative');
            const value = positiveEntry.value !== 0 ? positiveEntry.value : negativeEntry.value;
            return (
                <div className="bg-[#1f2937] text-white p-2 rounded-md border border-white/20">
                    <p className="font-bold">{`${label}`}</p>
                    <p className="text-sm">{`Contribution: ${value}`}</p>
                </div>
            );
        }
        return null;
    };
    return (
        <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
                <BarChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" strokeOpacity={0.3} />
                    <XAxis dataKey="word" tick={{ fill: '#6b7280' }} />
                    <YAxis tick={{ fill: '#6b7280' }} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }} />
                    <Legend />
                    <ReferenceLine y={0} stroke="#6b7280" strokeWidth={2} />
                    <Bar dataKey="Positive" fill="#36D399" />
                    <Bar dataKey="Negative" fill="#F87272" />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
};


function MainPage() {
    // Your state management logic
    const [text, setText] = useState("");
    const [sentimentRes, setSentimentRes] = useState(null);
    const [explanationRes, setExplanationRes] = useState(null);
    const [sentimentLoading, setSentimentLoading] = useState(false);
    const [explanationLoading, setExplanationLoading] = useState(false);
    const [sentimentErr, setSentimentErr] = useState("");
    const [explanationErr, setExplanationErr] = useState("");

    const axiosPublic = useAxiosPublic();

    // Your data fetching logic
    const handleAnalyzeSentiment = async () => {
        setSentimentErr("");
        setExplanationErr("");
        setSentimentRes(null);
        setExplanationRes(null);
        setSentimentLoading(true);
        setExplanationLoading(true);

        try {
            const pred = await axiosPublic.post("/predict", { text });
            setSentimentRes(pred.data);
        } catch (e) {
            setSentimentErr(e?.response?.data?.error || e.message);
        } finally {
            setSentimentLoading(false);
        }

        try {
            const expl = await axiosPublic.post("/explain", { text });
            setExplanationRes(expl.data);
        } catch (e) {
            setExplanationErr(e?.response?.data?.error || e.message);
        } finally {
            setExplanationLoading(false);
        }
    };

    const handleClear = () => {
        setText("");
        setSentimentRes(null);
        setExplanationRes(null);
        setSentimentErr("");
        setExplanationErr("");
    };

    const getSentimentTextColor = (label) => {
        if (label === 'Positive') return 'text-[#10b981]';
        if (label === 'Negative') return 'text-[#ef4444]';
        return 'text-[#6b7280]';
    };

    const getSentimentBgColor = (label) => {
        if (label === 'Positive') return 'bg-[#10b981]';
        if (label === 'Negative') return 'bg-[#ef4444]';
        return 'bg-[#6b7280]';
    };
    
    const formatConfidence = (score) => `${(score * 100).toFixed(1)}%`;


    return (
        <div className="min-h-screen bg-gray-50 text-[#1f2937] font-sans">
            <header className="absolute top-0 left-0 right-0 z-10 p-4">
                <nav className="max-w-6xl mx-auto flex justify-between items-center">
                    <a className="flex items-center gap-2 text-2xl font-bold text-white" href="#">
                        <AcademicCapIcon className="w-8 h-8" />
                        LexiCoders
                    </a>
                    <div className="hidden lg:flex items-center gap-4 text-white font-medium">
                        <a className="hover:underline text-white/90 hover:text-white" href="#">Pricing</a>
                        <a className="hover:underline text-white/90 hover:text-white" href="#">Blog</a>
                        <a className="hover:underline text-white/90 hover:text-white" href="#">Contact</a>
                        <a className="py-2 px-4 border border-white/70 rounded-lg text-white hover:bg-white hover:text-[#4A00B6] transition-colors" href="#">Book a Demo</a>
                    </div>
                </nav>
            </header>
            <main>
                {/* Hero Section */}
                <div className="relative bg-gradient-to-br from-[#4A00B6] to-[#8E2DE2] pt-32 pb-48 text-white overflow-hidden">
                    <div className="max-w-3xl mx-auto text-center px-4">
                        <h1 className="text-4xl md:text-6xl font-extrabold mb-4">Sentiment Analysis Checker</h1>
                        <p className="text-xl opacity-90">Use sentiment analysis to quickly detect feelings and pain points.</p>
                    </div>
                    <div className="absolute bottom-0 left-0 w-full">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320" preserveAspectRatio="none"><path fill="#f9fafb" fillOpacity="1" d="M0,224L48,213.3C96,203,192,181,288,186.7C384,192,480,224,576,245.3C672,267,768,277,864,256C960,235,1056,181,1152,160C1248,139,1344,149,1392,154.7L1440,160L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path></svg>
                    </div>
                </div>

                {/* Analyzer & Results Section */}
                <div className="relative -mt-32 px-4 pb-16">
                    <div className="max-w-4xl mx-auto">
                        {/* Input Card */}
                        <div className="bg-white p-6 shadow-2xl rounded-xl">
                            <textarea
                                className="w-full h-40 p-4 text-base border border-gray-200 rounded-lg resize-none focus:border-[#4A00B6] focus:ring-2 focus:ring-[#4A00B6]/50 outline-none transition"
                                placeholder="Paste your own customer feedback, reviews or basic text..."
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                            />
                            <div className="flex flex-col sm:flex-row justify-center mt-5 gap-4">
                                <button
                                    className="py-3 px-8 text-lg font-semibold text-white bg-[#4A00B6] rounded-lg shadow-md hover:bg-[#5f1db3] focus:outline-none disabled:opacity-50 transition-all"
                                    onClick={handleAnalyzeSentiment}
                                    disabled={sentimentLoading || explanationLoading || !text.trim()}
                                >
                                    {(sentimentLoading || explanationLoading) ? (
                                        <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full inline-block"></span>
                                    ) : (
                                        <SparklesIcon className="w-6 h-6 inline-block mr-2" />
                                    )}
                                    {(sentimentLoading || explanationLoading) ? 'Analyzing...' : 'Analyze Sentiment'}
                                </button>
                                <button
                                    onClick={handleClear}
                                    className="py-3 px-8 text-lg font-semibold text-red-600 bg-white rounded-lg shadow-md border-2 border-red-500 hover:bg-red-50"
                                >
                                    Clear
                                </button>
                            </div>
                             {(sentimentErr || explanationErr) && (
                                <p className="text-center text-red-600 font-medium mt-4">
                                    Error: {sentimentErr || explanationErr}
                                </p>
                            )}
                        </div>
                        
                        {/* Conditional Rendering for Results */}
                        {sentimentLoading && <SkeletonResultCard />}
                        
                        <div className="mt-8 space-y-8">
                            {!sentimentLoading && sentimentRes && (
                                <div className="animate-fade-in grid grid-cols-1 lg:grid-cols-5 gap-8">
                                    <div className="lg:col-span-2 bg-white shadow-xl border rounded-xl p-6 flex flex-col items-center text-center">
                                        <h2 className="text-xl font-bold text-black/80">Sentiment Result</h2>
                                        <p className={`font-extrabold text-6xl my-4 ${getSentimentTextColor(sentimentRes.label)}`}>{sentimentRes.label}</p>
                                        <div className="w-full">
                                            <p className="font-medium text-black/60 mb-1">Confidence</p>
                                            <div className="w-full bg-gray-200 rounded-full h-2.5">
                                                <div className={`h-2.5 rounded-full ${getSentimentBgColor(sentimentRes.label)}`} style={{ width: `${sentimentRes.confidence * 100}%` }}></div>
                                            </div>
                                            <p className="text-2xl font-mono font-bold mt-2 text-black">{formatConfidence(sentimentRes.confidence)}</p>
                                        </div>
                                    </div>
                                    <div className="lg:col-span-3 bg-white shadow-xl border rounded-xl p-6">
                                        <h2 className="text-xl font-bold text-black/80 flex items-center gap-2"><CpuChipIcon className="w-6 h-6 text-[#4A00B6]" />AI Explanation</h2>
                                        <div className="my-2 border-t border-gray-200"></div>
                                        {explanationLoading && <div className="text-center p-4">Loading explanation...</div>}
                                        {explanationErr && <div className="text-center p-4 text-red-500">Could not load explanation.</div>}
                                        {explanationRes && (
                                            <div className="space-y-4">
                                                <div className="font-medium"><strong>Language:</strong> <span className="ml-2 py-1 px-2 text-sm border rounded-full">{explanationRes.language}</span></div>
                                                <div>
                                                    <strong className="block mb-2 font-medium">Word-level Contribution:</strong>
                                                    <div className="p-4 bg-gray-50 rounded-lg"><HighlightedText explanation={explanationRes.explanation} /></div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {explanationLoading && !sentimentLoading && (
                                 <div className="text-center p-4"><span className="loading loading-ring w-12 h-12 text-[#4A00B6]"></span></div>
                            )}
                            {!explanationLoading && explanationRes && (
                                <div className="bg-white shadow-xl border rounded-xl p-6">
                                    <h2 className="text-xl font-bold text-black/80 flex items-center gap-2 mb-4">
                                        <ChartBarIcon className="w-6 h-6 text-[#4A00B6]" />
                                        Contribution Analysis Chart
                                    </h2>
                                    <ExplanationChart explanation={explanationRes.explanation} />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* "How it helps" Section */}
                <section className="max-w-4xl mx-auto px-4 py-12 text-center">
                    <h2 className="text-4xl font-extrabold text-black mb-4">How can sentiment analysis help you?</h2>
                    <p className="text-lg text-black/70">
                        Understand customer feedback at scale, monitor brand perception, and prioritize product improvements by automatically classifying text into positive, negative, or neutral categories.
                    </p>
                </section>
            </main>
        </div>
    );
}

export default MainPage;