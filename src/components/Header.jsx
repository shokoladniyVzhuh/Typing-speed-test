function Header({bestScore}){
    return(
        <div className = "header">
            <div className = "introText">
                <p className = "title">Typing Speed Test</p>
                <p className = "lowerTitle">Type as fast as you can in 60 seconds</p>
            </div>
            <div className = "bestScore">
                <p>Personal Best: <span>{bestScore}</span></p>
            </div>
        </div>
    );
}

export default Header;