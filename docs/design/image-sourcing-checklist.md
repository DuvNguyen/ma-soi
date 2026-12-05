# Ma Sói image sourcing checklist

Start with two matching day and night backgrounds, one parchment texture, one face-down card design, and one matching set of status symbols. These assets can be reused across the most screens. The cemetery, match history, and victory screen have room for more distinctive artwork.

The current project has day and night backgrounds, wolf branding, a victory banner, and a full card plus a square avatar for all 48 catalog roles. Parchment is present in the current working copy. The suggestions below describe possible placements based on the source components.

## Backgrounds and shared components

| Where it appears | What to look for | Current assets |
| --- | --- | --- |
| **Day background** · Ban Ngày and daytime Bàn Chơi | A village at dawn or an engraved gold sun over a roofline. Place warm amber light around the edges and leave a quiet center behind the GM controls. | [Day background](../../public/bg-day-sun.jpg) |
| **Night background** · Ban Đêm and nighttime Bàn Chơi | The same village under a silver moon, with dark roofs and light fog. Match the horizon and framing to the day image. | [Night background](../../public/bg-night-moon.jpg) |
| **App header, browser tab, and home-screen icon** | A strong wolf-head silhouette with an outline that reads at 16 px. Use a more detailed version for larger modal art. | [Wolf mark](../../public/wolf-icon.png), [favicon](../../public/favicon.svg), and [app icons](../../public/manifest.json) |
| **Grimoire panels and section ribbons** | Warm, lightly grained paper with a flat center. A strip of folded parchment or dark leather can sit behind section titles. Use darker red edges for casualty announcements. | [Parchment](../../public/grimoire-parchment.jpg). A ribbon image would be new. |
| **Modal frames, confirmations, and settings** | Dark bookcloth or charcoal leather, aged-brass corners, and a faint wolf watermark in one corner. Use a transparent claw overlay for a sharper accent. | [Wolf head](../../public/wolf-head.png) and [claw marks](../../src/components/ui/ClawMarks.jsx). Material textures would be new. |
| **Buttons, icon buttons, tabs, chips, and toggles** | Flat red wax for primary actions, dark iron or wood for secondary actions, brass coins for icon buttons, and stitched leather for tabs. A lit and unlit candle can serve as a toggle motif. | Optional image treatments with an existing [button and frame asset brief](button-asset.breif.md). |
| **Player seats and target pickers** | A thin frame with an open center for the seat number, name, role, and vote count. Try aged brass for village seats, crimson for wolves, and ash gray for eliminated seats. Give selected seats a strong outline. Reuse the frame on the table, in voting, for night targets, and for sheriff succession. | [Seat cards](../../src/components/ui/PlayerSeatCard.jsx) have styled frames and can show existing role avatars. |
| **Status badges and navigation symbols** | Small, bold engravings for sheriff star, lovers’ hearts, protection shield, Seer eye, skull, crow feather, crossed ballot, sleep vial, hypnosis spiral, rusted blade, and wolf fang. Match the sun, moon, seats, and cemetery icons to the same line weight. | The current UI uses icons, emoji, and wolf art. A matching set would be new. |

## Game screens and modals

| Screen or component | Image to source and placement | Reference |
| --- | --- | --- |
| **New game setup** · deck, players, saved groups | A hand-bound deck or stacked cards beside the deck heading, an illustrated seating plan on the players tab, and a tied ledger on the saved groups tab. | [Game setup](../../src/components/UnifiedGameSetupModal.jsx) |
| **Deck templates, inventory, and role library** | Reuse role portraits in previews. Add one face-down card back for unknown or unassigned roles, a fanned stack for the inventory, and reusable covers for deck templates such as a lantern, wolf crest, and moon sigil. | [Templates](../../src/components/DeckTemplateModal.jsx), [inventory](../../src/components/DeckInventoryRadar.jsx), [library](../../src/components/RoleLibraryModal.jsx) |
| **Night step header and role-holder panels** | Use the active role portrait as the focal image and a square crop of the same portrait beside role holders. A moon-phase strip can frame the step counter while names and numbers remain live text. | [Night step header](../../src/components/night/NightStepHeader.jsx) |
| **Night actions and Wolf Whisper** | Use a shield for Bảo Vệ, an eye or crystal for Tiên Tri, two visibly distinct bottles for Phù Thủy, linked hearts for Cupid, and a wolf crest for the pack. Reuse special-role portraits or signature props. Use a folded red-sealed note for Wolf Whisper. | [Night actions](../../src/components/night/NightRoleAction.jsx), [Wolf Whisper](../../src/components/WolfWhisperBox.jsx) |
| **Night summary, footer, and dawn transition** | Put a marked ledger beside the summary heading, a thin brass divider near the step controls, and a small sunrise over the village ridge by the transition. Keep targets and outcomes on a plain surface. | [Night view](../../src/components/NightPhaseView.jsx) |
| **Day casualties and announcements** | Use the same parchment frame for both outcomes. Try a lantern or rising sun for a quiet morning and black wax or ribbon for casualties. Place the illustration beside the names to keep them easy to scan. | [Day announcements](../../src/components/day/DayCasualtyAnnouncement.jsx) |
| **Day timer, voting, and role-event banners** | Use an hourglass for discussion, a ballot box or scales for voting, and a wax stamp for a tie or decree. Use a sheriff star for election and succession, role portraits for Hunter and Avenger events, and crossed blades for the Knight duel. A small crescent suits the return to night. | [Day view](../../src/components/DayPhaseView.jsx), [sheriff succession](../../src/components/SheriffSuccessionModal.jsx) |
| **Player details, role assignment, and action dialogs** | Frame the revealed role with brass or parchment. Use the shared card back before reveal and small icons for links such as lovers, parent, or counterpart. A wax mark can sit beside a recorded action. | [Action dialog](../../src/components/ActionModal.jsx) |
| **Cemetery and player journey** | Use a low-contrast iron gate or headstones in the cemetery header and an unlit candle for the empty state. Put an open journal by the player journey heading and the relevant portrait beside each role change. | [Cemetery](../../src/components/CemeteryModal.jsx), [player journey](../../src/components/PlayerJourneyModal.jsx) |
| **Saved groups and match history** | Use a ruled roster ledger for groups, a bound chronicle for past matches, and an empty shelf or a closed book in empty states. Reuse victory emblems in match summaries. | [Player groups](../../src/components/PlayerRosterModal.jsx), [match history](../../src/components/MatchHistoryModal.jsx) |
| **Game settings and confirmations** | Put a dark book cover, engraved key, or candle at the top. Use plain surfaces behind switches and values, and a small wax mark beside confirmation text. | [Settings](../../src/components/GameSettingsModal.jsx), [shared dialog](../../src/components/ui/GothicDialog.jsx) |
| **Victory screen** | Source a blank hanging cloth banner with a wide center plus interchangeable emblems. Use a crimson wolf, a gold village lantern, linked hearts, or a third-party sigil. The app can place the winner and result over the banner. | [Existing banner](../../public/victory-banner.png), [victory screen](../../src/components/GameOverModal.jsx) |
| **Optional guide and website link preview** | An open illustrated grimoire fits the guide component, which sits outside the main app flow. Use a wide crop of the village with the wolf mark for shared links. | [Guide](../../src/components/GameGuideModal.jsx), [site metadata](../../index.html) |

## Role portraits

Source one portrait per role and crop it twice. The existing pipeline targets a **360 × 540 card** and a **160 × 160 avatar**. Keep the face or identifying object near the center so it reads on compact player seats. See the [role catalog](../../src/data/roles.js) and [card and avatar pipeline](../../scripts/build-role-art.mjs).

| Roles | Visual cues |
| --- | --- |
| **Dân Làng, Dân Thường, Cô Bé, Già Làng, Cảnh Sát Trưởng / Trưởng Làng, Thằng Ngố, Oan Nhân** | Lantern bearer, field worker, watchful child, elder with staff, brass office badge, fool’s cap, lone figure under tilted scales. |
| **Tiên Tri, Bảo Vệ, Thợ Săn, Phù Thủy, Cupid, Dược Sĩ, Bà Đồng, Người Gọi Hồn** | Crystal or eye, shield, hunter’s silhouette, paired potion bottles, bow with linked hearts, apothecary vials, spirit cards, candle-lit silhouette. |
| **Hai Chị Em, Ba Anh Em, Thẩm Phán Lắp Bắp, Hiệp Sĩ Kiếm Gỉ, Kị Sĩ, Người Thuần Phục Gấu, Cáo** | Two siblings, three siblings, judge with gavel, visibly rusted blade, polished dueling blade, handler with bear, sharp fox silhouette. |
| **Con Quạ, Con Quạ Plus, Thiên Sứ, Nguyệt Nữ, Thầy Thôi Miên, Người Múa Rối, Người Thổi Sáo** | Perched crow, crow with a distinct crest, folded wings, silver crescent, spiral or pendulum, marionette strings, wooden flute. |
| **Sói Thường, Sói Con, Sói Trắng, Sói Lớn Xấu Xa, Sói Quỷ, Sói Bị Nguyền, Sói Lửa, Anh Em Sói** | Dark wolf, smaller cub, frost-white coat, broad scarred silhouette, marked alpha, curse sigil, ember-lit coat, paired wolf profiles. |
| **Nửa Người Nửa Sói, Chó Sói / Bán Sói / Sói Lai, Đứa Trẻ Hoang Dã, Ảnh Tử, Ăn Trộm, Diễn Viên, Người Đầy Tớ Tận Tụy** | Split human–wolf profile, hound with a wolf shadow, forest child, mirrored silhouette, gloved hand with a stolen card, theater mask, servant carrying a key. |
| **Kẻ Đốt Nhà, Thành Viên Giáo Phái, Sát Thủ, Kẻ Báo Thù** | Torch by a dark doorway, hooded figure with a shared sigil, concealed blade, figure holding a broken personal token. |

## Sourcing notes

- Look for gothic woodcut or inked tarot portraits. Use photographs or scans for paper, cloth, leather, and iron textures.
- Get a wide background and a portrait phone crop with the same focal point.
- Use transparent PNG or WebP for overlays, ornaments, and cutouts.
- Leave clean space where the app places Vietnamese text, player names, or counts.
