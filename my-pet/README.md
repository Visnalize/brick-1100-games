# My Pet

Virtual pets: Amstaff (first pet) and black Schnauzer (second pet), selectable in the Nokia text menu, each with a user-chosen name, for Brick 1100. Main menu: Pet, Nome, Status, Manual and Ações; the Ações submenu has Alimentar, Brincar, Carinho, Banho, Dormir, Remedio, Treinar and Passear. Dozens of
monochrome animations (idle, blink, yawn, wag, sit, lie, sleep, dream,
eat, drink, play, run, jump, roll, dig, bark, howl, sniff, scratch,
sneeze, bath, shake, heart, sad, sick, train, walk, bone, ball, dance,
spin, fall, look, ear, tongue, hungry, tired, happy, angry, scared...),
stats decay over time and persist.

Sprites (3332 frames, 48x64, 10 shades) are stored losslessly compressed
inside script.js (4 bits/pixel + DEFLATE + base64) and decoded at load,
keeping the exact same animations and transitions in ~2.1 MB.
