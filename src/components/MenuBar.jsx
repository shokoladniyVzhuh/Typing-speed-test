import { useEffect, useState } from 'react';

function MenuBar({wpm, accuracy, isStarted, onStart, onStop}){
    wpm = wpm || 0;
    accuracy = (accuracy || 0) + '%';

    const [time, setTime] = useState(60);

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
      };

    useEffect(() => {
        if(!isStarted) return;
        setTime(60);
    }, [isStarted]);

    useEffect(() => {
        if (!isStarted) return;
        if (time <= 0) return;
    
        const id = setTimeout(() => {
          setTime((t) => t - 1);
        }, 1000);
    
        return () => clearTimeout(id);
    }, [isStarted, time]);

    useEffect(() => {
        if(!isStarted) return;
        if(time !== 0) return;

        onStop?.();
    }, [isStarted, time]);

    const difficulty = [
        {id: 'easy', label:'Easy'},
        {id: 'medium', label: 'Medium'},
        {id: 'hard', label: 'Hard'},
    ];
    const [activeDifficulty, setActiveDifficulty] = useState('easy');
    const [timed, setTimed] = useState();
    const [activeMode, setActiveMode] = useState('timed');
    const mode = [
        {id: 'timed', label: 'Timed(60s)'},
        {id: 'passage', label: 'Passage'},
    ];

    return(
        <div className = "menuBar">
            <div className="wpm">
                <p>WPM: <span>{wpm}</span></p>
            </div>
            <div className="accuracy">
                <p>Accuracy: <span>{accuracy}</span></p>
            </div>
            <div className="time">
                <p>Time: <span>{formatTime(time)}</span></p>
            </div>
            <div className="space"></div>
            <div className="difficulty">
                <p>Difficulty: <span className="buttonBar">
                    {difficulty.map(item =>{
                        return(
                            <button 
                            key={item.id}
                            onClick={() => setActiveDifficulty(item.id)}
                            className={activeDifficulty === item.id ? 'active' : ''}
                            >{item.label}</button>
                        )
                    })}
                    </span></p>
            </div>
            <div className="mode">
                <p>Mode: <span className="buttonBar">
                    {mode.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => setActiveMode(item.id)}
                            className={activeMode === item.id ? 'active' : ''}
                        >
                            {item.label}
                        </button>
                    ))}
                    </span></p>
            </div>
        </div>
    );
}

export default MenuBar;