const Game = require("../models/Game");

const ownerOfGame = async (req, res, next) => {
    const gameOwner = await Game.findById(req.params.id);  
    const requestingUserId = req.user._id;

    if(gameOwner.ownerId === requestingUserId) {
        return res.status(403).json({ message: "You are not the owner of this game" });
    }
    next();
}


exports = module.exports = {
    ownerOfGame
};