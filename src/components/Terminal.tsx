import React, { useState, useRef, useEffect } from 'react';
import { useTerminal } from '../hooks/useTerminal';

const Terminal: React.FC = () => {
  const { lines, currentPath, executeCommand, getCommandSuggestions, navigateHistory } = useTerminal();
  const [currentInput, setCurrentInput] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [selectedSuggestion, setSelectedSuggestion] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new lines are added
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [lines]);

  // Focus input on mount and keep it focused
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCurrentInput(value);
    
    if (value.trim()) {
      const commands = getCommandSuggestions(value.trim());
      setSuggestions(commands);
      setSelectedSuggestion(-1);
    } else {
      setSuggestions([]);
      setSelectedSuggestion(-1);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case 'Enter':
        if (selectedSuggestion >= 0 && suggestions[selectedSuggestion]) {
          setCurrentInput(suggestions[selectedSuggestion]);
          setSuggestions([]);
          setSelectedSuggestion(-1);
        } else {
          executeCommand(currentInput);
          setCurrentInput('');
          setSuggestions([]);
          setSelectedSuggestion(-1);
        }
        break;
        
      case 'ArrowUp':
        e.preventDefault();
        if (suggestions.length > 0) {
          setSelectedSuggestion(prev => 
            prev <= 0 ? suggestions.length - 1 : prev - 1
          );
        } else {
          const historyCommand = navigateHistory('up');
          setCurrentInput(historyCommand);
        }
        break;
        
      case 'ArrowDown':
        e.preventDefault();
        if (suggestions.length > 0) {
          setSelectedSuggestion(prev => 
            prev >= suggestions.length - 1 ? -1 : prev + 1
          );
        } else {
          const historyCommand = navigateHistory('down');
          setCurrentInput(historyCommand);
        }
        break;
        
      case 'Tab':
        e.preventDefault();
        if (suggestions.length > 0) {
          setCurrentInput(suggestions[selectedSuggestion >= 0 ? selectedSuggestion : 0]);
          setSuggestions([]);
          setSelectedSuggestion(-1);
        }
        break;
        
      case 'Escape':
        setSuggestions([]);
        setSelectedSuggestion(-1);
        break;
    }
  };

  const getLineClassName = (type: string) => {
    switch (type) {
      case 'command':
        return 'terminal-prompt font-bold';
      case 'error':
        return 'terminal-error';
      case 'info':
        return 'terminal-info';
      case 'warning':
        return 'terminal-warning';
      default:
        return 'terminal-output';
    }
  };

  const handleTerminalClick = () => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  return (
    <div className="h-screen bg-background text-foreground flex flex-col font-mono overflow-hidden">
      {/* Terminal Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-muted border-b border-border">
        <div className="flex items-center space-x-2">
          <span className="text-sm terminal-muted font-bold">Terminal</span>
        </div>
        <div className="text-sm terminal-muted">
          {currentPath}
        </div>
      </div>

      {/* Terminal Output */}
      <div 
        ref={outputRef}
        className="flex-1 overflow-y-auto p-4 cursor-text"
        onClick={handleTerminalClick}
      >
        {lines.map((line) => (
          <div 
            key={line.id} 
            className={`terminal-line ${getLineClassName(line.type)} whitespace-pre-wrap break-words`}
          >
            {line.content}
          </div>
        ))}
        
        {/* Current Input Line */}
        <div className="flex items-baseline terminal-line">
          <span className="terminal-prompt font-bold">{currentPath}$ </span>
          <div className="flex-1 relative flex items-baseline">
            <input
              ref={inputRef}
              type="text"
              value={currentInput}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              className="bg-transparent border-none outline-none flex-1 text-foreground font-mono leading-none"
              autoComplete="off"
              spellCheck={false}
            />
            <span className="terminal-cursor ml-0">|</span>
          </div>
        </div>

        {/* Auto-completion Suggestions */}
        {suggestions.length > 0 && (
          <div className="mt-2 p-2 bg-muted border border-border rounded">
            <div className="text-xs terminal-muted mb-1">Suggestions:</div>
            {suggestions.map((suggestion, index) => (
              <div
                key={suggestion}
                className={`px-2 py-1 cursor-pointer rounded text-sm ${
                  index === selectedSuggestion
                    ? 'bg-accent text-accent-foreground'
                    : 'hover:bg-accent/50'
                }`}
                onClick={() => {
                  setCurrentInput(suggestion);
                  setSuggestions([]);
                  setSelectedSuggestion(-1);
                  if (inputRef.current) {
                    inputRef.current.focus();
                  }
                }}
              >
                {suggestion}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Terminal Footer */}
      <div className="px-4 py-2 bg-muted border-t border-border">
        <div className="flex items-center justify-between text-xs terminal-muted">
          <div className="flex space-x-4">
            <span>↑↓ History</span>
            <span>Tab Autocomplete</span>
            <span>Type "help" for commands</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span>Online</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Terminal;
