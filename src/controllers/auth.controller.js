import {User} from "../models/user.models.js"
import { ApiResponse } from "../utils/api-response.js"
import { ApiError } from "../utils/api-error.js"
import { asynchandler } from "../utils/async-handler.js"
import { emailverificationmailgenContent,forgotPasswordmailgenContent, sendEmail } from "../utils/mail.js"
import jwt, { decode } from "jsonwebtoken"

const generateaccessandrefreshtokens=async(userId)=>{
    try{
        const user=await User.findById(userId);
        const accessToken=user.generateAccessToken();
        const refreshToken=user.generateRefreshToken();

        user.refreshToken=refreshToken
        await user.save({validateBeforeSave: false})
        return {accessToken,refreshToken}
    }catch(error){
        throw new ApiError(
            500,
            "Something went wrong while taking this token",
        )
    }
}

const registeruser= asynchandler(async(req,res)=>{
    const {email,username,password,role}=req.body;

    const existedUser=await User.findOne({
        $or: [{username},{email}]
    })

    if(existedUser){
        throw new ApiError(409,"User with email or username already exists",[])
    }
    const user=await User.create({
        email,
        password,
        username,
        role,
        isEmailVerified: false
    })

    const {unHashedToken, HashedToken, tokenexpiry}=user.generateTemporaryToken();

    user.emailVerificationToken=HashedToken
    user.emailVerificationExpiry=tokenexpiry

    await user.save({validateBeforeSave: false})

    await sendEmail(
        {
            email: user?.email,
            subject: "Please verify your email",
            mailgenContent:emailverificationmailgenContent(
                user.username,
                `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unHashedToken}`,
            ),
        }
    )
    
    const createdUser=await User.findById(user._id).select(
        "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
    )

    if(!createdUser){
        throw new ApiError(500,"Something went wrong while registering a user")
    }

    return res.status(201).json(
        new ApiResponse(
            200,
            {user: createdUser},
            "User registered successfully and verification email has been sent on your email"
        )
    )
});

const login=asynchandler(async(req,res)=>{
    const {email,password,username}=req.body;
    if(!email){
        throw new ApiError(400,"email is required");
    }
    const user=await User.findOne({email});

    if(!user){
        throw new ApiError(400,"User does not exists");
    }
    const isPasswordValid=await user.isPasswordcorrect(password);

    if(!isPasswordValid){
        throw new ApiError(400,"Invalid credentials");
    }

    const {accessToken,refreshToken}=await generateaccessandrefreshtokens(
        user._id,
    );

    const loggedInUser=await User.findById(user._id).select(
        "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
    )

    const options={
        httpOnly: true,
        secure: true,
    }

    return res
        .status(200)
        .cookie("accessToken",accessToken,options)
        .cookie("refreshToken",refreshToken,options)
        .json(
            new ApiResponse(
                200,
                {
                    user: loggedInUser,
                    accessToken,
                    refreshToken,
                },
                "User logged in successfully",
            ),
        )
})

const logoutUser=asynchandler(async(req,res)=>{
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $set:{
                refreshToken: "",
            }
        },
        {
            new:true,
        }
    )
    const options={
        httpOnly: true,
        secure: true,
    }

    return res
        .status(200)
        .clearCookie("accessToken",options)
        .clearCookie("refreshToken",options)
        .json(new ApiResponse(200,{},"User logged out"))
})

const getCurrentUser=asynchandler(async(req,res)=>{
    return res
        .status(200)
        .json(new ApiResponse(200,req.user,"Current user is fetched successfully"));
}) 

const verifyEmail =asynchandler(async(req,res)=>{
    const {verificationToken} = req.params;
    if(!verificationToken){
        throw new ApiError(400,"Email verification token is missing");
    }

    let HashedToken=crypto  
        .createHash("sha256")
        .update(verificationToken)
        .digest("hex")

    const user=await User.findOne({
        emailVerificationToken: HashedToken,
        emailVerificationExpiry: {$gt: Date.now() },
    })

    if(!user){
        throw new ApiError(400,"Token is invalid");
    }

    user.emailVerificationToken=undefined;
    user.emailVerificationExpiry=undefined;

    user.isEmailVerified=true;
    await user.save({validateBeforeSave: false});

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                isEmailVerified: true
            },
            "Email is verified",
        ),
    );
});

const resendEmailVerfication=asynchandler(async(req,res)=>{
    const user=await User.findOne(req.user?._id);
    if(!user){
        throw new ApiError(404,"User not found");
    }
    if(user.isEmailVerified){
        throw new ApiError(409,"Email is already verfied");
    }
    const {unHashedToken,HashedToken,tokenexpiry}=user.generateRefreshToken();

    user.emailVerificationToken=HashedToken;
    user.emailVerificationExpiry=tokenexpiry;

    await user.save({validateBeforeSave:false});

    await sendEmail({
        email: user?.email,
        subject: "Please verify your email",
        mailgenContent: emailverificationmailgenContent(
            user.username,
            `${req.protocol}://${req.get("host")}/api/v1/users/verify-wmail/${unHashedToken}`,
        )
    })

    return res
        .status(200)
        .json(new ApiResponse(200,{},"Mail has been send to youe email ID"));
                
})

const refreshAccessToken=asynchandler(async(req,res)=>{
    const incomigRefreshToken=req.cookie.refreshToken || req.body.refreshToken;

    if(!incomigRefreshToken){
        throw new ApiError(401,"Unauthorized access");
    }
    try {
        const decodedToken=jwt.verify(
            incomigRefreshToken,
            process.env.REFRESH_TOKEN_SECRET,    
        );
        const user=await User.findById(decodedToken?._id);
        if(!user){
            throw new ApiError(401,"Invalid refresh token");
        }
        if(incomigRefreshToken !== user?.refreshToken){
            throw new ApiError(401,"Refreshtoken is expired");
        }

        const options={
            httpOnly: true,
            secure: true,
        }

        const {accessToken, refreshToken: newRefreshToken}=await generateaccessandrefreshtokens(user._id);

        user.refreshToken=newRefreshToken;
        await user.save();

        return res
            .status(200)
            .cookie("accessToken",accessToken,options)
            .cookie("refreshToken",newRefreshToken,options)
            .json(
                new ApiResponse(
                    200,
                    {
                        accessToken,refreshToken: newRefreshToken
                    },
                    "Access token refrshed",
                ),
            );
    } catch (error) {
        throw new ApiError(401,"Invalid refresh token");
    }
})

const forgotPasswordRequest=asynchandler(async(req,res)=>{
    const {email} =req.body;

    const user=await User.findOne({email});

    if(!user){
        throw new ApiError(404,"User does not exists",[]);
    }
    const {unHashedToken,HashedToken,tokenexpiry}=user.generateTemporaryToken();

    user.forgetPasswordToken=HashedToken;
    user.forgetPasswordExpiry=tokenexpiry;

    await user.save({ validateBeforeSave: false});

    await sendEmail({
        email: user?._id,
        subject: "Password reset request",
        mailgenContent: forgotPasswordmailgenContent(
            user.username,
            `${process.env.FORGET_PASSWORD_REDIRECT_URL}/${unHashedToken}`,
        )
    })

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {},
                "Password reset mail has been sent on your mail id",
            )
        )
})

const resetForgotPassword=asynchandler(async(req,res)=>{
    const {resetToken}=req.params;
    const{newPassword}=req.body;

    let HashedToken=crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");
    
    const user=await User.findOne({
        forgetPasswordToken: HashedToken,
        forgetPasswordExpiry: {$gt: Date.no()}
    })

    if(!user){
        throw new ApiError(489,"Token is invalid or expired");
    }

    user.forgetPasswordExpiry=undefined;
    user.forgetPasswordToken=undefined;
    
    user.password=newPassword;
    await user.save({validateBeforeSave: false});

    return res
        .status(200)
        .json(new ApiResponse(200,{},"Password reset successfully"));

})

const changeCurrentPassword=asynchandler(async(req,res)=>{
    const {oldPassword,newPassword}=req.body;

    const user=await User.findById(req.user?._id);

    const isPasswordValid=await user.isPasswordCorrect(oldPassword);

    if(!isPasswordValid){
        throw new ApiError(400,"Invalid old Password");
    }

    user.password=newPassword;
    await user.save({validateBeforeSave: false});

    return res
        .status(200)
        .json(new ApiResponse(200,{},"Password changed successfully"));

})

export {registeruser,login,logoutUser,getCurrentUser,verifyEmail,resendEmailVerfication,refreshAccessToken,forgotPasswordRequest,resetForgotPassword,changeCurrentPassword};


