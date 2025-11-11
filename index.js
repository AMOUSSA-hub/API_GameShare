const express = require('express');
const app = express();

const mongoose = require('mongoose');
const User = require('./models/User');
const { authenticateUser, generateToken } = require('./middleware/auth');
const { asyncHandler, AppError } = require('./utils/error');
const Game = require('./models/Game');
const { ownerOfGame } = require('./middleware/owner');
const Review = require('./models/Review');


// Charge les variables d'environnement à partir du fichier .env
require('dotenv').config();

// Middleware pour parser le JSON dans les requêtes entrantes
app.use(express.json());



//Récupérer l'URL de connexion MOngoDB 
const mongoUrl = process.env.MONGODB_URL;



// Connexion à MongoDB
mongoose.connect(mongoUrl, {})
    .then(() => {
        console.log("MongoDB connected");
    })
    .catch((err) => {
        console.error("MongoDB connection error:", err);
        process.exit(1);
    });


/* AUTH */
// Route d'inscription d'un utilisateur
app.post('/auth/register', asyncHandler(async (req, res) => {
    const { username, email, password } = req.body;

    // Vérifie que tous les champs sont fournis
    if(!username || !email || !password) {
        throw new AppError("All fields are required", 400);
    }
    // Créer l'uitilisateur et génère un token JWT
    const user = new User({ username, email, password });
    await user.save();
    const jwtToken = generateToken(user._id);

    res.status(201).json({
        message: "User registered successfully",
        user: user,
        token: jwtToken
    });
}));

// Route de connexion d'un utilisateur
app.post('/auth/login', asyncHandler( async (req, res) => {
    const { email, password } = req.body;
    // Vérifie que tous les champs sont fournis
    if(!email || !password) {
        throw new AppError("Email and password are required", 400);
    }

    // Trouve l'utilisateur et vérifie le mot de passe
    const user = await User.findOne({ email: email });
    if(!user) {
        throw new AppError("Invalid email or password", 400);
    }
    const passwordMatch = await user.comparePassword(password);
    if(!passwordMatch) {
        throw new AppError("Invalid email or password", 400);
    }

    // Génère un token JWT
    const jwtToken = generateToken(user._id);
    return res.status(200).json({
        message: "Login successful",
        user: user,
        token: jwtToken
    });
}));

// Route pour récupérer les informations de l'utilisateur authentifié
app.get('/auth/me', authenticateUser, asyncHandler (async (req, res) => { 
    console.log("Authenticated user:", req.user);
    return res.status(200).json({ user : req.user.toJSON()}); 
        
}));


/* GAMES */
// Route pour ajouter un nouveau jeu
app.post('/games',authenticateUser, asyncHandler(async (req, res) => {
     const { title,platform, genre, releaseYear} = req.body;

    // Vérifie que tous les champs sont fournis
    if(!title|!platform|!genre|!releaseYear) {
        throw new AppError("Fields required : title, platform, genre, releaseYear. ", 400);
    }
    // Créer l'uitilisateur et génère un token JWT
    const game = new Game({ title: title, platform : platform, genre : genre, releaseYear : releaseYear, ownerId: req.user._id });
    await game.save();

    res.status(201).json({
        message: "Game registered successfully",
        game: game
    });
}));

// Route pour récupérer les informations d'un jeu par son ID
app.get("/games/:id", asyncHandler (async (req,res) => {
    const gameId = req.params.id;
    const game = await Game.findById(gameId).populate('ownerId', 'username email').populate('borrowedBy', 'username email');
    if(!game) {
        throw new AppError("Game not found", 404);
    }
    res.status(200).json({ game : game });
}));
// Route pour récupérer la liste des jeux avec filtres optionnels
app.get("/games", asyncHandler (async (req,res) => {
    const platform = req.query.platform;
    const genre = req.query.genre;
    const status = req.query.status;

    const filter = {};
    if(platform) filter.platform = platform;
    if(genre) filter.genre = genre;
    if(status) filter.status = status;

    const games = await Game.find(filter).populate('ownerId', 'username email').populate('borrowedBy', 'username email');
    res.status(200).json({ games : games });    

}));

// Route pour mettre à jour les informations d'un jeu par son ID
app.put("/games/:id", authenticateUser,ownerOfGame, asyncHandler (async (req,res) => {
    const updatedGame = await Game.findByIdAndUpdate(req.params.id,req.body,{new: true,runValidators: true});
    return res.status(200).json({ game : updatedGame });
}));
// Route pour supprimer un jeu par son ID
app.delete("/games/:id", authenticateUser,ownerOfGame, asyncHandler (async (req,res) => {
    await Game.findByIdAndDelete(req.params.id);
    return res.status(204).end();
        
}));

//PRET
// Route pour empreinter un livre
app.post("/games/:id/borrow", authenticateUser, asyncHandler (async (req,res) => {
    const gameId = req.params.id;
    const game =  await Game.findById(gameId);
    if(!game) {
        throw new AppError("Game not found", 404);
    }
    //vérfie si le jeu n'est pas déjà emprunté
    if(game.status === 'borrowed') {
        throw new AppError("Game is already borrowed", 400);
    }
    //vérifie si ce n'est pas le propriétaire qui essaye d'emprunter son propre jeu
    if(game.ownerId.toString() === req.user._id.toString() ){
            throw new AppError("You are the owner of this game, you can't borrow it !", 400);
    }

    game.status = 'borrowed';
    game.borrowedBy = req.user._id;
    await game.save();
    res.status(200).json({ message: "Game borrowed successfully", game : game });
}));



//Route pour retourner un livre
app.post("/games/:id/return", authenticateUser, asyncHandler (async (req,res) => {
    const gameId = req.params.id;
    const game =  await Game.findById(gameId);
    if(!game) {
        throw new AppError("Game not found", 404);
    }


     //vérifier qu'il est bien emprunté
    if(game.status !== 'borrowed'  ) {
        throw new AppError("Game is not borrowed", 400);
    }

    //Vérifier que vous êtes que c'est bien l'emprunteur
     if(game.borrowedBy.toString() !== req.user._id.toString() ){
        throw new AppError("You are not the one who borrow this game !", 404);
     }

    
    game.status = 'available';rating, comment 
    game.borrowedBy = req.user._id;
    await game.save();
    return res.status(200).json({ message: "Game returned successfully", game : game });
}));

// Route pour obtenir la liste des jeux empruntés par un utilisateur
app.get('/users/borrowed',asyncHandler (async (req,res) => {
    const games = await Game.find({status:'borrowed'}).populate('ownerId', 'username email').populate('borrowedBy', 'username email');
    return res.status(200).json({ games : games });    

}));


/* AVIS */
//Route pour créer un avis
app.post('/games/:gamesId/reviews', authenticateUser,asyncHandler(async (req,res) =>{
   
   
    try {
        const gameId = req.params.gamesId;
        const userId = req.user._id;
        const { rating,comment } = req.body;

        // Vérifie que tous les champs sont fournis
        if(!rating || !comment ) {
            throw new AppError("All fields are required", 400);
        }


        const review = new Review({gameId,userId,rating,comment})
        await review.save();

        return res.status(201).json({
            message: "Review registered successfully !",
            review: review
        });

     } catch (error) {
        // Vérifier si c'est une erreur de doublon
        if (error.code === 11000) {
            return res.status(409).json({
                error: 'You have already reviewed this game !'
            });
        }
        
        // Autres erreurs de validation
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                error: error.message
            });
        }
        
        res.status(500).json({
            error: 'Server error',
            details: error.message
        });
    }
}))

//Route pour modifier un avis
app.put('/reviews/:reviewId',authenticateUser,asyncHandler(async (req,res) =>{

    const reviewId = req.params.reviewId;
    const review =  await Review.findById(reviewId);
    
    const { rating,comment } = req.body;
    
    if(review.userId.toString() !== req.user._id.toString()){
        throw new AppError("Vous n'êtes pas l'auteur de cet avis.", 404);
    }

const updatedReview = await Review.findByIdAndUpdate(
   reviewId,
  { rating, comment },
  { new: true,runValidators: true}
);
    return res.status(200).json({
        message: "Review updated successfully !",
        review: updatedReview
    });

}))

//Route pour supprimer un avis
app.delete('/reviews/:reviewId', authenticateUser, asyncHandler (async (req,res) => {

    const review = await Review.findById(req.params.reviewId);

    if(!review){
        throw new AppError("Avis introuvable ! ",404);
    }

    if(review.userId.toString() !== req.user._id.toString()){
        throw new AppError("Vous n'êtes pas l'auteur de cet avis !",404);
    }

    await Review.deleteOne(review);
    return res.status(204).end();
        
}));

// Route pour obtenir la note moyenne pour un jeu
app.get('/games/:gameId/reviews', asyncHandler (async (req,res)=>{
    const reviews = await Review.find({gameId :req.params.gameId });
     return res.status(200).json({
        reviews:reviews.reduce((acc,review) => acc + review.rating, 0)/ reviews.length
    });
}))


// Démarre le serveur sur un port (ici 3000)
app.listen(3000, () => {
  console.log(`Server is running at http://localhost:3000`);
});



