// index.js
const { Client, GatewayIntentBits, Partials, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionsBitField } = require("discord.js");
const { token, supportRoleId, categoryId, ticketChannelId } = require("./config.json");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ],
  partials: [Partials.Channel]
});

client.once("ready", () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
});

// Send initial ticket embed (run once or via command)
client.on("messageCreate", async (message) => {
  if (message.content === "!setupTicket" && message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
    const embed = new EmbedBuilder()
      .setTitle("Support Ticket")
      .setDescription("Create a ticket using the button below. /nDo not abuse the ticket system or you will face punishment.")
      .setColor("Blue");

    const button = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("open_ticket")
        .setLabel("Open Ticket")
        .setStyle(ButtonStyle.Primary)
    );

    await message.guild.channels.cache.get(ticketChannelId).send({ embeds: [embed], components: [button] });
    message.reply("Ticket panel sent!");
  }
});

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isButton()) return;

  // Create Ticket
  if (interaction.customId === "open_ticket") {
    const existing = interaction.guild.channels.cache.find(
      c => c.name === `ticket-${interaction.user.id}`
    );

    if (existing) {
      return interaction.reply({ content: "You already have an open ticket.", ephemeral: true });
    }

    const ticketChannel = await interaction.guild.channels.create({
      name: `ticket-${interaction.user.id}`,
      type: 0, // GuildText
      parent: categoryId, // Ticket category ID
      permissionOverwrites: [
        {
          id: interaction.guild.id, // Everyone
          deny: [PermissionsBitField.Flags.ViewChannel],
        },
        {
          id: interaction.user.id, // Ticket opener
          allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages],
        },
        {
          id: supportRoleId, // Support role
          allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages],
        },
      ],
    });

    const embed = new EmbedBuilder()
      .setTitle("📩 New Ticket")
      .setDescription("A support member will be with you shortly.")
      .setColor("Green");

    const closeButton = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("close_ticket")
        .setLabel("Close Ticket")
        .setStyle(ButtonStyle.Danger)
    );

    await ticketChannel.send({ content: `<@${interaction.user.id}> <@&${supportRoleId}>`, embeds: [embed], components: [closeButton] });

    await interaction.reply({ content: `Your ticket has been created: ${ticketChannel}`, ephemeral: true });
  }

  // Close Ticket
  if (interaction.customId === "close_ticket") {
    if (!interaction.member.roles.cache.has(supportRoleId)) {
      return interaction.reply({ content: "Only support staff can close tickets.", ephemeral: true });
    }

    await interaction.channel.send("Ticket will be closed in 5 seconds...");
    setTimeout(() => {
      interaction.channel.delete().catch(() => {});
    }, 5000);

    await interaction.reply({ content: "Closing ticket...", ephemeral: true });
  }
});

client.login(token);
