use anchor_lang::prelude::*;

declare_id!("9qogLxLiepd4TqrMZY9uWzFkEHJMTzjUTfREYYe4F5fd");

#[program]
pub mod upgrade_test {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        msg!("Greetings from: {:?}", ctx.program_id);
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
