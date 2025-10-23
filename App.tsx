
import React, { useState } from 'react';
import MainView from './components/MainView';
import { useLanguage, useTranslation } from './context/LanguageContext';
import useLocalStorage from './hooks/useLocalStorage';
import type { ApiKeys } from './types';

// Enums
enum View {
  ASSISTANT,
  SETTINGS,
  ABOUT,
}

// Header Component
const Header: React.FC<{
  currentView: View;
  setCurrentView: (view: View) => void;
}> = ({ currentView, setCurrentView }) => {
  const { language, setLanguage } = useLanguage();
  const t = useTranslation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const navItemClasses = "cursor-pointer px-3 py-2 rounded-md text-sm font-medium transition-colors";
  const mobileNavItemClasses = "cursor-pointer block px-3 py-2 rounded-md text-base font-medium";
  const activeClasses = "bg-habitica-main text-white";
  const inactiveClasses = "text-habitica-text-secondary hover:bg-habitica-dark hover:text-white";

  const handleNavClick = (view: View) => {
    setCurrentView(view);
    setIsMenuOpen(false);
  };

  return (
    <nav className="bg-habitica-dark shadow-lg mb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <span className="font-bold text-lg sm:text-xl text-habitica-text">Habitica Voice AI Assistant</span>
          </div>
          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-4">
            <button onClick={() => handleNavClick(View.ASSISTANT)} className={`${navItemClasses} ${currentView === View.ASSISTANT ? activeClasses : inactiveClasses}`}>{t.nav_assistant}</button>
            <button onClick={() => handleNavClick(View.SETTINGS)} className={`${navItemClasses} ${currentView === View.SETTINGS ? activeClasses : inactiveClasses}`}>{t.nav_settings}</button>
            <button onClick={() => handleNavClick(View.ABOUT)} className={`${navItemClasses} ${currentView === View.ABOUT ? activeClasses : inactiveClasses}`}>{t.nav_about}</button>
            <div className="relative">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'en' | 'ru')}
                className="bg-habitica-main border border-habitica-light text-white text-sm rounded-lg focus:ring-habitica-highlight focus:border-habitica-highlight block w-full p-2"
              >
                <option value="en">English</option>
                <option value="ru">Русский</option>
              </select>
            </div>
          </div>
          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="inline-flex items-center justify-center p-2 rounded-md text-habitica-text-secondary hover:text-white hover:bg-habitica-dark focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white" aria-controls="mobile-menu" aria-expanded={isMenuOpen}>
              <span className="sr-only">Open main menu</span>
              {isMenuOpen ? (
                <svg className="block h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="block h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden" id="mobile-menu">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            <button onClick={() => handleNavClick(View.ASSISTANT)} className={`${mobileNavItemClasses} w-full text-left ${currentView === View.ASSISTANT ? activeClasses : inactiveClasses}`}>{t.nav_assistant}</button>
            <button onClick={() => handleNavClick(View.SETTINGS)} className={`${mobileNavItemClasses} w-full text-left ${currentView === View.SETTINGS ? activeClasses : inactiveClasses}`}>{t.nav_settings}</button>
            <button onClick={() => handleNavClick(View.ABOUT)} className={`${mobileNavItemClasses} w-full text-left ${currentView === View.ABOUT ? activeClasses : inactiveClasses}`}>{t.nav_about}</button>
            <div className="pt-2">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'en' | 'ru')}
                className="bg-habitica-main border border-habitica-light text-white text-sm rounded-lg focus:ring-habitica-highlight focus:border-habitica-highlight block w-full p-2"
              >
                <option value="en">English</option>
                <option value="ru">Русский</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

// Settings View Component
const SettingsView: React.FC = () => {
    const t = useTranslation();
    const [keys, setKeys] = useLocalStorage<ApiKeys>('api-keys', { geminiApiKey: '', habiticaUserId: '', habiticaApiToken: '' });
    const [geminiApiKey, setGeminiApiKey] = useState(keys.geminiApiKey);
    const [habiticaUserId, setHabiticaUserId] = useState(keys.habiticaUserId);
    const [habiticaApiToken, setHabiticaApiToken] = useState(keys.habiticaApiToken);
    const [saved, setSaved] = useState(false);

    const handleSave = () => {
        setKeys({
            geminiApiKey: geminiApiKey.trim(),
            habiticaUserId: habiticaUserId.trim(),
            habiticaApiToken: habiticaApiToken.trim(),
        });
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    return (
        <div className="max-w-2xl mx-auto bg-habitica-dark p-4 sm:p-8 rounded-lg shadow-xl animate-fade-in">
            <h1 className="text-3xl font-bold mb-6 text-center text-habitica-highlight">{t.settings_title}</h1>

            <div className="space-y-6 mb-8">
                <div>
                    <label htmlFor="geminiApiKey" className="block text-sm font-medium text-habitica-text-secondary mb-1">{t.settings_gemini_key}</label>
                    <input
                        type="password"
                        id="geminiApiKey"
                        value={geminiApiKey}
                        onChange={(e) => setGeminiApiKey(e.target.value)}
                        className="w-full bg-habitica-main border border-habitica-light rounded-md px-3 py-2 text-habitica-text focus:outline-none focus:ring-2 focus:ring-habitica-highlight"
                        placeholder={t.settings_gemini_placeholder}
                    />
                </div>
                <div>
                    <label htmlFor="userId" className="block text-sm font-medium text-habitica-text-secondary mb-1">{t.settings_habitica_user_id}</label>
                    <input
                        type="text"
                        id="userId"
                        value={habiticaUserId}
                        onChange={(e) => setHabiticaUserId(e.target.value)}
                        className="w-full bg-habitica-main border border-habitica-light rounded-md px-3 py-2 text-habitica-text focus:outline-none focus:ring-2 focus:ring-habitica-highlight"
                        placeholder="e.g., f3e1b5b0-a3a8-4c8d-8a21-12a8a8a4b8b8"
                    />
                </div>
                <div>
                    <label htmlFor="apiToken" className="block text-sm font-medium text-habitica-text-secondary mb-1">{t.settings_habitica_api_token}</label>
                    <input
                        type="password"
                        id="apiToken"
                        value={habiticaApiToken}
                        onChange={(e) => setHabiticaApiToken(e.target.value)}
                        className="w-full bg-habitica-main border border-habitica-light rounded-md px-3 py-2 text-habitica-text focus:outline-none focus:ring-2 focus:ring-habitica-highlight"
                        placeholder={t.settings_habitica_api_token_placeholder}
                    />
                </div>
                <button
                    onClick={handleSave}
                    className={`w-full font-bold py-2 px-4 rounded-md transition-all duration-300 ${saved ? 'bg-green-500' : 'bg-habitica-highlight hover:bg-opacity-80'} text-white`}
                >
                    {saved ? t.settings_saved_button : t.settings_save_button}
                </button>
            </div>
             <div className="bg-habitica-main p-4 rounded-md border border-habitica-light">
                <h2 className="text-xl font-semibold mb-2 text-white">{t.settings_howto_title}</h2>
                <ol className="list-decimal list-inside space-y-2 text-habitica-text-secondary">
                  <li>{t.settings_howto_step1} <a href="https://habitica.com" target="_blank" rel="noopener noreferrer" className="text-habitica-highlight hover:underline">Habitica</a>.</li>
                  <li>{t.settings_howto_step2}</li>
                  <li>{t.settings_howto_step3}</li>
                  <li>{t.settings_howto_step4}</li>
                  <li>{t.settings_howto_step5}</li>
                </ol>
                <p className="mt-4 text-xs text-habitica-text-secondary/80">{t.settings_privacy_note}</p>
            </div>
            <div className="bg-habitica-main p-4 rounded-md border border-habitica-light mt-8">
                <h2 className="text-xl font-semibold mb-2 text-white">{t.settings_howto_gemini_title}</h2>
                <ol className="list-decimal list-inside space-y-2 text-habitica-text-secondary">
                    <li>{t.settings_howto_gemini_step1} <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-habitica-highlight hover:underline">Google AI Studio</a>.</li>
                    <li>{t.settings_howto_gemini_step2}</li>
                    <li>{t.settings_howto_gemini_step3}</li>
                </ol>
            </div>
        </div>
    );
};

// About View Component
const AboutView: React.FC = () => {
    const t = useTranslation();
    const headingStyle = "text-3xl font-bold mb-6 text-center text-habitica-highlight";

    return (
        <div className="max-w-4xl mx-auto bg-habitica-dark p-4 sm:p-8 rounded-lg shadow-xl animate-fade-in">
            <div className="pb-8">
                <h1 className={headingStyle}>{t.about_title}</h1>
                <div className="space-y-4 text-habitica-text-secondary max-w-3xl mx-auto text-lg">
                    <p>{t.about_p1}</p>
                    <p>{t.about_p2}</p>
                </div>
            </div>
            <hr className="border-t-2 border-habitica-main opacity-50 my-8" />
            <div className="py-8">
                <h2 className={headingStyle}>{t.about_how_to_use_title}</h2>
                <ol className="list-decimal list-inside space-y-3 text-habitica-text-secondary max-w-md mx-auto text-lg">
                    <li>{t.about_how_to_use_1}</li>
                    <li>{t.about_how_to_use_2}</li>
                    <li>{t.about_how_to_use_3}</li>
                    <li>{t.about_how_to_use_4}</li>
                </ol>
            </div>
            <hr className="border-t-2 border-habitica-main opacity-50 my-8" />
            <div className="pt-8">
                <h2 className={headingStyle}>{t.about_developer_title}</h2>
                <div className="space-y-4 text-habitica-text-secondary max-w-3xl mx-auto text-lg">
                    <p dangerouslySetInnerHTML={{ __html: t.about_developer_p1 }}></p>
                    <p dangerouslySetInnerHTML={{ __html: t.about_developer_p2 }}></p>
                    <p dangerouslySetInnerHTML={{ __html: t.about_developer_p3 }}></p>
                    <p dangerouslySetInnerHTML={{ __html: t.about_developer_p4 }}></p>
                </div>
            </div>
        </div>
    );
};


// App Component
const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.ASSISTANT);
  
  const renderView = () => {
    switch(currentView) {
      case View.ASSISTANT:
        return <MainView />;
      case View.SETTINGS:
        return <SettingsView />;
      case View.ABOUT:
        return <AboutView />;
      default:
        return <MainView />;
    }
  };

  return (
    <div className="min-h-screen bg-habitica-darker">
      <Header currentView={currentView} setCurrentView={setCurrentView} />
      <main>
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          {renderView()}
        </div>
      </main>
    </div>
  );
};

export default App;
