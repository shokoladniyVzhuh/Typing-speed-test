import Header from './components/Header';
import MenuBar from './components/MenuBar';
import MainField from './components/MainField';
import { useState } from 'react';

function App() {

    const [isStarted, setIsStarted] = useState(false);

    const handleStart = () => {setIsStarted(true);}
    const handleStop = () => {setIsStarted(false);}

    return (
        <div>
            <Header />
            <MenuBar isStarted = {isStarted} onStop = {handleStop} />
            <MainField isStarted = {isStarted} onStart = {handleStart} />
        </div>
    );
}

export default App;