import {body} from "express-validator"

const userRegisterVaildator=()=>{
    return [
        body("email")
            .trim()
            .notEmpty()
            .withMessage("Email is required")
            .isEmail()
            .withMessage("Email is invalid"),
        body("username")
            .trim()
            .notEmpty()
            .withMessage("Username is required")
            .isLowercase()
            .withMessage("Username must be in lower case")
            .isLength({min:3})
            .withMessage("Username must be at least 3 characters long"),
        body("password")
            .trim()
            .notEmpty()
            .withMessage("Password is required"),
        body("fullname")
            .optional()
            .trim(),
    ];
}

const userLoginValidator=()=>{
    return[
        body("email")
            .optional()
            .isEmail()
            .withMessage("Email is invalid"),
        body("password")
        .notEmpty()
        .withMessage("Password is required"),
    ];
}

const userChangePasswordValidator=()=>{
    return[
        body("oldPassword").notEmpty().withMessage("Old Password is required"),
        body("newPassword").notEmpty().withMessage("New Password is required"),
    ]
}

const userForgetPasswordValidator=()=>{
    return[
        body("email")
            .notEmpty()
            .withMessage("Email is required")
            .isEmail()
            .withMessage("Email is required")
    ]
}

const userResetForgotPasswordValidator=()=>{
    return[
        body("newPassword").notEmpty().withMessage("Password is required")
    ]
}

export {
    userRegisterVaildator,
    userLoginValidator,
    userResetForgotPasswordValidator,
    userForgetPasswordValidator,
    userChangePasswordValidator
};
