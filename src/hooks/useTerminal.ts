import { useState, useCallback, useRef, useEffect } from 'react';

export interface TerminalLine {
  id: string;
  type: 'command' | 'output' | 'error' | 'info' | 'warning';
  content: string;
  timestamp: Date;
}

export interface FileSystemNode {
  name: string;
  type: 'file' | 'directory';
  children?: { [key: string]: FileSystemNode };
  content?: string;
  size?: number;
}

export interface SystemInfo {
  cpu: number;
  memory: { used: number; total: number };
  processes: Array<{ pid: number; name: string; cpu: number; memory: number }>;
}

const initialFileSystem: { [key: string]: FileSystemNode } = {
  home: {
    name: 'home',
    type: 'directory',
    children: {
      user: {
        name: 'user',
        type: 'directory',
        children: {
          'documents': {
            name: 'documents',
            type: 'directory',
            children: {
              'readme.txt': {
                name: 'readme.txt',
                type: 'file',
                content: 'Welcome to the terminal simulator!',
                size: 35
              }
            }
          },
          'downloads': {
            name: 'downloads',
            type: 'directory',
            children: {}
          }
        }
      }
    }
  },
  bin: {
    name: 'bin',
    type: 'directory',
    children: {
      'ls': { name: 'ls', type: 'file', size: 12345 },
      'pwd': { name: 'pwd', type: 'file', size: 8765 },
      'cd': { name: 'cd', type: 'file', size: 9876 }
    }
  },
  etc: {
    name: 'etc',
    type: 'directory',
    children: {}
  }
};

export const useTerminal = () => {
  const [lines, setLines] = useState<TerminalLine[]>([
    {
      id: '1',
      type: 'info',
      content: 'Terminal Simulator v1.0.0',
      timestamp: new Date()
    },
    {
      id: '2',
      type: 'info',
      content: 'Type "help" for available commands.',
      timestamp: new Date()
    }
  ]);
  
  const [currentPath, setCurrentPath] = useState('/home/user');
  const [fileSystem, setFileSystem] = useState(initialFileSystem);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [systemInfo, setSystemInfo] = useState<SystemInfo>({
    cpu: 0,
    memory: { used: 0, total: 8192 },
    processes: []
  });

  const historyRef = useRef<string[]>([]);

  // Load command history from localStorage
  useEffect(() => {
    const savedHistory = localStorage.getItem('terminal-history');
    if (savedHistory) {
      const history = JSON.parse(savedHistory);
      setCommandHistory(history);
      historyRef.current = history;
    }
  }, []);

  // Generate mock system data
  useEffect(() => {
    const interval = setInterval(() => {
      setSystemInfo({
        cpu: Math.floor(Math.random() * 100),
        memory: {
          used: Math.floor(Math.random() * 6144) + 1024,
          total: 8192
        },
        processes: [
          { pid: 1, name: 'systemd', cpu: 0.1, memory: 156 },
          { pid: 123, name: 'chrome', cpu: Math.random() * 30, memory: Math.random() * 512 + 256 },
          { pid: 456, name: 'code', cpu: Math.random() * 20, memory: Math.random() * 256 + 128 },
          { pid: 789, name: 'node', cpu: Math.random() * 15, memory: Math.random() * 128 + 64 },
          { pid: 999, name: 'terminal', cpu: 2.1, memory: 45 }
        ]
      });
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const addLine = useCallback((type: TerminalLine['type'], content: string) => {
    const newLine: TerminalLine = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      content,
      timestamp: new Date()
    };
    setLines(prev => [...prev, newLine]);
  }, []);

  const navigateToPath = (path: string): FileSystemNode | null => {
    const segments = path.split('/').filter(Boolean);
    let current = fileSystem;
    
    for (const segment of segments) {
      if (current[segment] && current[segment].type === 'directory') {
        current = current[segment].children || {};
      } else {
        return null;
      }
    }
    
    return { name: '', type: 'directory', children: current };
  };

  const resolvePath = (path: string): string => {
    if (path.startsWith('/')) {
      return path;
    }
    
    const currentSegments = currentPath.split('/').filter(Boolean);
    const pathSegments = path.split('/').filter(Boolean);
    
    for (const segment of pathSegments) {
      if (segment === '..') {
        currentSegments.pop();
      } else if (segment !== '.') {
        currentSegments.push(segment);
      }
    }
    
    return '/' + currentSegments.join('/');
  };

  const processNaturalLanguage = (input: string): string[] => {
    const commands: string[] = [];
    const lower = input.toLowerCase();

    // Create folder patterns
    if (lower.includes('create') && (lower.includes('folder') || lower.includes('directory'))) {
      const folderMatch = input.match(/(?:folder|directory) (?:called|named) (\w+)/i);
      if (folderMatch) {
        commands.push(`mkdir ${folderMatch[1]}`);
      }
    }

    // Move file patterns
    if (lower.includes('move') && lower.includes('into')) {
      const moveMatch = input.match(/move (\S+) into (\S+)/i);
      if (moveMatch) {
        commands.push(`mv ${moveMatch[1]} ${moveMatch[2]}/`);
      }
    }

    // List files patterns
    if (lower.includes('show') && (lower.includes('files') || lower.includes('contents'))) {
      commands.push('ls');
    }

    // Check system patterns
    if (lower.includes('check') || lower.includes('show')) {
      if (lower.includes('cpu') || lower.includes('processor')) {
        commands.push('cpu');
      }
      if (lower.includes('memory') || lower.includes('ram')) {
        commands.push('mem');
      }
      if (lower.includes('process')) {
        commands.push('proc');
      }
    }

    return commands.length > 0 ? commands : [input];
  };

  const executeCommand = useCallback((input: string) => {
    const trimmedInput = input.trim();
    if (!trimmedInput) return;

    // Add to history
    const newHistory = [...historyRef.current, trimmedInput];
    setCommandHistory(newHistory);
    historyRef.current = newHistory;
    localStorage.setItem('terminal-history', JSON.stringify(newHistory));
    setHistoryIndex(-1);

    // Show command
    addLine('command', `${currentPath}$ ${trimmedInput}`);

    // Process natural language or regular commands
    const commands = trimmedInput.startsWith('/') || 
                    ['ls', 'pwd', 'cd', 'mkdir', 'rm', 'clear', 'help', 'cpu', 'mem', 'proc', 'export', 'history'].includes(trimmedInput.split(' ')[0])
                    ? [trimmedInput] 
                    : processNaturalLanguage(trimmedInput);

    commands.forEach(command => {
      const [cmd, ...args] = command.split(' ');

      switch (cmd) {
        case 'help':
          addLine('info', 'Available commands:');
          addLine('output', '  ls                 - List directory contents');
          addLine('output', '  pwd                - Print working directory');
          addLine('output', '  cd <dir>           - Change directory');
          addLine('output', '  mkdir <name>       - Create directory');
          addLine('output', '  rm <file>          - Remove file');
          addLine('output', '  clear              - Clear screen');
          addLine('output', '  cpu                - Show CPU usage');
          addLine('output', '  mem                - Show memory usage');
          addLine('output', '  proc               - Show running processes');
          addLine('output', '  history            - Show command history');
          addLine('output', '  export             - Export command history');
          addLine('output', '  help               - Show this help');
          addLine('info', 'Natural language examples:');
          addLine('output', '  "create a folder called test"');
          addLine('output', '  "show cpu usage"');
          addLine('output', '  "move file1.txt into documents"');
          break;

        case 'ls':
          const currentDir = navigateToPath(currentPath);
          if (currentDir?.children) {
            const items = Object.values(currentDir.children);
            if (items.length === 0) {
              addLine('output', '(empty directory)');
            } else {
              items.forEach(item => {
                const icon = item.type === 'directory' ? '📁' : '📄';
                const size = item.size ? ` (${item.size}B)` : '';
                addLine('output', `${icon} ${item.name}${size}`);
              });
            }
          } else {
            addLine('error', 'ls: cannot access directory');
          }
          break;

        case 'pwd':
          addLine('output', currentPath);
          break;

        case 'cd':
          if (args.length === 0) {
            setCurrentPath('/home/user');
            addLine('output', 'Changed to home directory');
          } else {
            const targetPath = resolvePath(args[0]);
            const targetDir = navigateToPath(targetPath);
            if (targetDir) {
              setCurrentPath(targetPath);
              addLine('output', `Changed to ${targetPath}`);
            } else {
              addLine('error', `cd: ${args[0]}: No such directory`);
            }
          }
          break;

        case 'mkdir':
          if (args.length === 0) {
            addLine('error', 'mkdir: missing operand');
          } else {
            const dirName = args[0];
            setFileSystem(prev => {
              const newFs = { ...prev };
              const currentDir = navigateToPath(currentPath);
              if (currentDir?.children) {
                const pathSegments = currentPath.split('/').filter(Boolean);
                let current = newFs;
                
                for (const segment of pathSegments) {
                  if (current[segment]?.children) {
                    current = current[segment].children!;
                  }
                }
                
                current[dirName] = {
                  name: dirName,
                  type: 'directory',
                  children: {}
                };
              }
              return newFs;
            });
            addLine('output', `Directory '${dirName}' created`);
          }
          break;

        case 'rm':
          if (args.length === 0) {
            addLine('error', 'rm: missing operand');
          } else {
            const fileName = args[0];
            setFileSystem(prev => {
              const newFs = { ...prev };
              const currentDir = navigateToPath(currentPath);
              if (currentDir?.children && currentDir.children[fileName]) {
                const pathSegments = currentPath.split('/').filter(Boolean);
                let current = newFs;
                
                for (const segment of pathSegments) {
                  if (current[segment]?.children) {
                    current = current[segment].children!;
                  }
                }
                
                delete current[fileName];
                return newFs;
              }
              return prev;
            });
            addLine('output', `Removed '${fileName}'`);
          }
          break;

        case 'clear':
          setLines([]);
          break;

        case 'cpu':
          addLine('info', `CPU Usage: ${systemInfo.cpu.toFixed(1)}%`);
          const loadBar = '█'.repeat(Math.floor(systemInfo.cpu / 10)) + '░'.repeat(10 - Math.floor(systemInfo.cpu / 10));
          addLine('output', `[${loadBar}] ${systemInfo.cpu.toFixed(1)}%`);
          break;

        case 'mem':
          const memPercent = (systemInfo.memory.used / systemInfo.memory.total) * 100;
          addLine('info', `Memory Usage: ${systemInfo.memory.used}MB / ${systemInfo.memory.total}MB (${memPercent.toFixed(1)}%)`);
          const memBar = '█'.repeat(Math.floor(memPercent / 10)) + '░'.repeat(10 - Math.floor(memPercent / 10));
          addLine('output', `[${memBar}] ${memPercent.toFixed(1)}%`);
          break;

        case 'proc':
          addLine('info', 'Running Processes:');
          addLine('output', 'PID    NAME           CPU%   MEM(MB)');
          addLine('output', '────────────────────────────────────');
          systemInfo.processes.forEach(proc => {
            const pidStr = proc.pid.toString().padEnd(6);
            const nameStr = proc.name.padEnd(14);
            const cpuStr = proc.cpu.toFixed(1).padStart(5);
            const memStr = proc.memory.toFixed(0).padStart(6);
            addLine('output', `${pidStr} ${nameStr} ${cpuStr}%  ${memStr}`);
          });
          break;

        case 'export':
          const historyText = commandHistory.join('\n');
          const blob = new Blob([historyText], { type: 'text/plain' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'terminal-history.txt';
          a.click();
          URL.revokeObjectURL(url);
          addLine('info', 'Command history exported to terminal-history.txt');
          break;

        case 'history':
          if (commandHistory.length === 0) {
            addLine('output', 'No command history available');
          } else {
            addLine('info', `Command History (${commandHistory.length} commands):`);
            commandHistory.forEach((cmd, index) => {
              addLine('output', `${(index + 1).toString().padStart(3)}: ${cmd}`);
            });
          }
          break;

        default:
          if (commands.length === 1) {
            addLine('error', `${cmd}: command not found`);
            addLine('info', 'Type "help" for available commands or use natural language');
          }
          break;
      }
    });
  }, [currentPath, fileSystem, systemInfo, commandHistory, addLine]);

  const getCommandSuggestions = useCallback((input: string): string[] => {
    const commands = ['ls', 'pwd', 'cd', 'mkdir', 'rm', 'clear', 'help', 'cpu', 'mem', 'proc', 'export', 'history'];
    return commands.filter(cmd => cmd.startsWith(input.toLowerCase()));
  }, []);

  const navigateHistory = useCallback((direction: 'up' | 'down'): string => {
    if (direction === 'up') {
      const newIndex = Math.min(historyIndex + 1, commandHistory.length - 1);
      setHistoryIndex(newIndex);
      return commandHistory[commandHistory.length - 1 - newIndex] || '';
    } else {
      const newIndex = Math.max(historyIndex - 1, -1);
      setHistoryIndex(newIndex);
      return newIndex === -1 ? '' : commandHistory[commandHistory.length - 1 - newIndex] || '';
    }
  }, [historyIndex, commandHistory]);

  return {
    lines,
    currentPath,
    executeCommand,
    getCommandSuggestions,
    navigateHistory,
    clearTerminal: () => setLines([])
  };
};