const mongoose = require('mongoose');
const bcrypt = require('bcrypt');


// Schéma de l'utilisateur
const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        trim: true,
        minlength: 3,
        maxlength: 30,
        unique: true
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        match: [/^\S+@\S+\.\S+$/, 'Please use a valid email address.']
    },
    password: {
        type: String,
        required: true,
        minlength: 6
    },
    bio : {
        type: String,
        maxlength: 300
    },
    createdAt: {
        type: Date,
        default: Date.now
    }

}, { timestamps: true });

// Hashe le mot de passe avant de sauvegarder l'utilisateur
 userSchema.pre('save', async function (next){
    if(!this.isModified('password')) {
        return next();
    }

    try {
        const salt = await bcrypt.genSalt(10);
        this.password =  await bcrypt.hash(this.password, salt);
        next();
    }catch (error) {
        return next(error);
    }
})

// Méthode pour vérifier le mot de passe
userSchema.methods.comparePassword = async function(passwordFromUser) {
    return bcrypt.compare(passwordFromUser, this.password);
}

//Convertir l'utilisateur en JSON
userSchema.methods.toJSON = function() {
    const userObject = this.toObject();
    delete userObject.password;
    return userObject;
}


const User = mongoose.model('User', userSchema);
module.exports = User;

