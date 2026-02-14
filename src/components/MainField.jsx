import { useState } from 'react';

function MainField({isStarted, onStart, onStop}){
    return(
        <div className = "mainField" data-started = {isStarted}>
            <div className = "taskText">
                <p>
                    Some example Some example Some example
                </p>
            </div>
            <div className = "overlay">
                <button className = "startBtn" onClick = {onStart}>Start</button>
            </div>
        </div>
    )
}

export default MainField;