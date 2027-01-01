if(process.env.UPCLASS_ENV==="production"||process.env.UPCLASS_ACCOUNTS==="1")throw Error("Local practice only");
process.env.UPCLASS_MEADOW_MINI="1";
