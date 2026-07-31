<script>
  import { createEventDispatcher } from 'svelte';
  import IconButton from './IconButton.svelte';
  import { IconStar } from '../icons.js';

  export let active = false;
  export let size = 'sm';

  let popping = false;
  const dispatch = createEventDispatcher();

  function handleClick() {
    popping = true;
    setTimeout(() => (popping = false), 220);
    dispatch('click');
  }
</script>

<IconButton
  label={active ? 'Remove from favorites' : 'Add to favorites'}
  {size}
  class={popping ? 'rd-pop' : ''}
  on:click={handleClick}
>
  <IconStar size={16} stroke={1.7} fill={active ? 'currentColor' : 'none'} />
</IconButton>
