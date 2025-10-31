import {Router} from "express";
import {registeruser,login,logoutUser,getCurrentUser,verifyEmail,resendEmailVerfication,refreshAccessToken,forgotPasswordRequest,resetForgotPassword,changeCurrentPassword} from "../controllers/auth.controller.js"
import {validate} from "../middlewares/validator.middleware.js"

import { userRegisterVaildator,userLoginValidator,userResetForgotPasswordValidator,
    userForgetPasswordValidator,
    userChangePasswordValidator } from "../validators/index.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
const router=Router();

//unsecured routes
router.route("/register").post(userRegisterVaildator(), validate, registeruser);

router.route("/login").post(userLoginValidator(),validate,login);

router.route("/verify-email/:verificationToken").get(verifyEmail);

router.route("/refresh-token").post(refreshAccessToken);

router
    .route("/forgot-password")
    .post(userForgetPasswordValidator(),validate,forgotPasswordRequest)
    
router
    .route("/reset-password/:resetToken")
    .post(userResetForgotPasswordValidator(),validate,resetForgotPassword)

//secured routes
router.route("/logout").post(verifyJWT,logoutUser)

router.route("/current-user").post(verifyJWT,getCurrentUser);

router
    .route("/change-password")
    .post(
        verifyJWT,
        userChangePasswordValidator(),
        validate,
        changeCurrentPassword
    );

router
    .route("/resend-email-verification")
    .post(verifyJWT,resendEmailVerfication);

export default router; 