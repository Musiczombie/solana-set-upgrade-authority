import {
    Connection,
    PublicKey,
    Keypair,
    Transaction,
    SystemProgram,
    sendAndConfirmTransaction,
    TransactionInstruction
} from "@solana/web3.js";
import fs from "fs";

const BPF_LOADER_UPGRADEABLE_PROGRAM_ID = new PublicKey(
    "BPFLoaderUpgradeab1e11111111111111111111111"
);

async function setUpgradeAuthority() {
    const connection = new Connection("https://api.devnet.solana.com", "confirmed");

    // 当前升级权限私钥（有权限执行修改）
    const currentUpgradeAuthority = Keypair.fromSecretKey(
        Uint8Array.from(JSON.parse(fs.readFileSync("/Users/eason/.config/solana/id2.json", "utf8")))
    );

    // 新的升级权限地址
    const newUpgradeAuthorityPubkey = new PublicKey("7tQdDwtrBENzisFzSvKaShpG7SV84fLewbwpdhE3jmNh");

    // programId
    const programId = new PublicKey("9qogLxLiepd4TqrMZY9uWzFkEHJMTzjUTfREYYe4F5fd");

    // Program Data Account 地址 = programId 的种子推导
    const programDataAddress = (
        await PublicKey.findProgramAddress(
            [programId.toBuffer()],
            BPF_LOADER_UPGRADEABLE_PROGRAM_ID
        )
    )[0];

    console.log(programDataAddress.toBase58())

    // 构造 SetAuthority 指令
    const keys = [
        { pubkey: programDataAddress, isWritable: true, isSigner: false },
        { pubkey: currentUpgradeAuthority.publicKey, isWritable: false, isSigner: true },
        { pubkey: newUpgradeAuthorityPubkey, isWritable: false, isSigner: false },
    ];

    const dataLayout = Buffer.from([4, 0, 0, 0])

    const ix = new TransactionInstruction({
        programId: BPF_LOADER_UPGRADEABLE_PROGRAM_ID,
        keys,
        data: dataLayout,
    });

    const tx = new Transaction().add(ix);

    const sig = await sendAndConfirmTransaction(connection, tx, [currentUpgradeAuthority]);
    console.log("✅ Upgrade authority changed, tx:", sig);
}

setUpgradeAuthority().catch(console.error);
