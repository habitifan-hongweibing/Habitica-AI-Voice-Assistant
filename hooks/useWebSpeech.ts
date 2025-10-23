import { useState, useEffect, useRef } from 'react';

// FIX: Add type definitions for the Web Speech API to resolve TypeScript errors.
// These are not included by default in standard DOM typings.
interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string;
}

interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  readonly transcript: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onstart: ((this: SpeechRecognition, ev: Event) => any) | null;
  onend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => any) | null;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null;
}

interface SpeechRecognitionStatic {
  new (): SpeechRecognition;
}

declare global {
  interface Window {
    SpeechRecognition: SpeechRecognitionStatic;
    webkitSpeechRecognition: SpeechRecognitionStatic;
  }
}

interface WebSpeechHook {
    isListening: boolean;
    transcript: string;
    startListening: () => void;
    stopListening: () => void;
    error: string | null;
    setLanguage: (lang: string) => void;
}

const useWebSpeech = (): WebSpeechHook => {
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [language, setLanguage] = useState('en-US');

    const recognitionRef = useRef<SpeechRecognition | null>(null);
    
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            setError('Speech recognition not supported in this browser.');
            return;
        }

        const recognition = new SpeechRecognition();
        
        // --- CORE FIX ---
        // Switched to non-continuous mode for stability and to prevent duplication.
        // The browser will now automatically detect the end of a single phrase and return one final result.
        // This is a simpler and more reliable method that matches the desired behavior.
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = language;
        
        recognition.onstart = () => {
            setIsListening(true);
        };

        recognition.onend = () => {
            setIsListening(false);
        };

        recognition.onerror = (event) => {
            setError(event.error);
            // Ensure listening state is always reset on error.
            setIsListening(false);
        };
        
        // The handler is now simplified for non-continuous mode. It receives one result and updates the state.
        recognition.onresult = (event) => {
            const finalTranscript = event.results[0][0].transcript;
            if (finalTranscript.trim()) {
                setTranscript(finalTranscript.trim());
            }
        };

        recognitionRef.current = recognition;

        // Enhanced cleanup to prevent memory leaks and unexpected behavior.
        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.onstart = null;
                recognitionRef.current.onend = null;
                recognitionRef.current.onerror = null;
                recognitionRef.current.onresult = null;
                recognitionRef.current.stop();
            }
        };
    }, [language]);

    const startListening = () => {
        if (recognitionRef.current && !isListening) {
            // Clear the transcript chunk from the *last* session before starting a new one.
            setTranscript('');
            setError(null);
            try {
                recognitionRef.current.start();
            } catch(e) {
                 console.error("Speech recognition could not start: ", e);
                 setError("Could not start recognition. Please try again.");
                 setIsListening(false);
            }
        }
    };

    const stopListening = () => {
        if (recognitionRef.current && isListening) {
            recognitionRef.current.stop();
        }
    };

    const setLang = (lang: string) => {
        setLanguage(lang);
    };

    return { isListening, transcript, startListening, stopListening, error, setLanguage: setLang };
};

export default useWebSpeech;